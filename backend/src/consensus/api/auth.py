from typing import Any, Optional

import httpx
from authlib.integrations.starlette_client import OAuth
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from fastapi.responses import RedirectResponse
from pydantic import BaseModel, EmailStr
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from consensus.api.deps import get_current_user
from consensus.core.config import settings
from consensus.core.database import get_db
from consensus.core.security import create_session_token
from consensus.models.user import OAuthAccount, User
from consensus.schemas.auth import UserResponse

router = APIRouter(prefix="/auth", tags=["Authentication"])

oauth = OAuth()

# 1. Google OIDC
oauth.register(
    name="google",
    client_id=settings.GOOGLE_CLIENT_ID or "placeholder",
    client_secret=settings.GOOGLE_CLIENT_SECRET or "placeholder",
    server_metadata_url="https://accounts.google.com/.well-known/openid-configuration",
    client_kwargs={"scope": "openid email profile"},
)

# 2. GitHub OAuth2
oauth.register(
    name="github",
    client_id=settings.GITHUB_CLIENT_ID or "placeholder",
    client_secret=settings.GITHUB_CLIENT_SECRET or "placeholder",
    access_token_url="https://github.com/login/oauth/access_token",
    authorize_url="https://github.com/login/oauth/authorize",
    api_base_url="https://api.github.com/",
    client_kwargs={"scope": "read:user user:email"},
)

SUPPORTED_PROVIDERS = {"google", "github", "shomei"}


@router.get("/login/{provider}")
async def login(provider: str, request: Request):
    """Initiates OAuth2/OIDC Authorization Code Flow."""
    provider_lower = provider.lower()
    if provider_lower not in SUPPORTED_PROVIDERS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported provider '{provider}'. Choose from: {sorted(SUPPORTED_PROVIDERS)}",
        )

    # Shomei custom authorization redirect
    if provider_lower == "shomei":
        if not settings.SHOMEI_CLIENT_ID:
            raise HTTPException(
                status_code=status.HTTP_501_NOT_IMPLEMENTED,
                detail="SHOMEI_CLIENT_ID is not configured in .env",
            )
        auth_url = f"{settings.SHOMEI_AUTH_URL.rstrip('/')}/{settings.SHOMEI_CLIENT_ID}"
        return RedirectResponse(url=auth_url, status_code=status.HTTP_302_FOUND)

    # Google / GitHub standard redirect via Authlib
    client = getattr(oauth, provider_lower, None)
    if client is None:
        raise HTTPException(
            status_code=status.HTTP_501_NOT_IMPLEMENTED,
            detail=f"Provider '{provider}' is not configured on this server.",
        )

    # Use APP_BASE_URL to avoid redirect_uri mismatch between proxy/direct ports
    base_url = settings.APP_BASE_URL.rstrip("/")
    redirect_uri = f"{base_url}/auth/callback/{provider_lower}"
    return await client.authorize_redirect(request, redirect_uri)


@router.get("/callback/{provider}", name="auth_callback")
async def auth_callback(
    provider: str,
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
):
    """Handles OAuth2/OIDC authorization code callback.

    Exchanges authorization code/shortcode for tokens, retrieves user profile,
    links or creates User & OAuthAccount in PostgreSQL, and issues an
    HTTP-only session cookie.
    """
    provider_lower = provider.lower()
    if provider_lower not in SUPPORTED_PROVIDERS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported provider '{provider}'",
        )

    provider_account_id: str = ""
    email: Optional[str] = None
    username: str = ""

    # -------------------------------------------------------------
    # Provider 1: Shomei Custom Auth Flow
    # -------------------------------------------------------------
    if provider_lower == "shomei":
        shortcode = request.query_params.get("shortcode") or request.query_params.get("code")
        if not shortcode:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Missing 'shortcode' in callback query parameters.",
            )

        async with httpx.AsyncClient() as client:
            token_resp = await client.post(
                settings.SHOMEI_TOKEN_URL,
                json={
                    "shortcode": shortcode,
                    "clientId": settings.SHOMEI_CLIENT_ID,
                    "clientSecret": settings.SHOMEI_CLIENT_SECRET,
                },
            )
            if token_resp.status_code != 200:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Shomei token exchange failed: {token_resp.text}",
                )

            token_data = token_resp.json()
            access_token = token_data.get("access_token")
            if not access_token:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="No access_token returned by Shomei token exchange.",
                )

            user_resp = await client.get(
                settings.SHOMEI_USERINFO_URL,
                headers={"Authorization": f"Bearer {access_token}"},
            )
            if user_resp.status_code != 200:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Failed to fetch user profile from Shomei: {user_resp.text}",
                )

            userinfo = user_resp.json()
            provider_account_id = str(userinfo.get("id") or userinfo.get("sub") or userinfo.get("user_id", ""))
            email = userinfo.get("email")
            username = userinfo.get("username") or userinfo.get("name") or (email.split("@")[0] if email else "ShomeiUser")

    # -------------------------------------------------------------
    # Provider 2 & 3: Google & GitHub via Authlib
    # -------------------------------------------------------------
    else:
        client = getattr(oauth, provider_lower, None)
        if client is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Provider '{provider}' is not available",
            )

        try:
            token = await client.authorize_access_token(request)
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"OAuth token exchange failed: {str(e)}",
            )

        if provider_lower == "google":
            userinfo = token.get("userinfo")
            if not userinfo:
                userinfo = await client.userinfo(token=token)
            provider_account_id = str(userinfo.get("sub", ""))
            email = userinfo.get("email")
            username = userinfo.get("name") or (email.split("@")[0] if email else "GoogleUser")

        elif provider_lower == "github":
            resp = await client.get("user", token=token)
            profile = resp.json()
            provider_account_id = str(profile.get("id"))
            username = profile.get("login", f"gh_user_{provider_account_id}")
            email = profile.get("email")

            if not email:
                emails_resp = await client.get("user/emails", token=token)
                emails_data = emails_resp.json()
                for entry in emails_data:
                    if entry.get("primary") and entry.get("verified"):
                        email = entry.get("email")
                        break

    if not provider_account_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not retrieve provider account ID from OAuth response.",
        )
    if not email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A verified email address is required from your OAuth provider.",
        )

    # -------------------------------------------------------------
    # Database Linking & Persistence
    # -------------------------------------------------------------
    stmt = (
        select(OAuthAccount)
        .options(selectinload(OAuthAccount.user))
        .where(
            OAuthAccount.provider == provider_lower,
            OAuthAccount.provider_account_id == provider_account_id,
        )
    )
    result = await db.execute(stmt)
    oauth_account = result.scalar_one_or_none()

    if oauth_account:
        user = oauth_account.user
    else:
        # Check if email is already registered
        user_stmt = select(User).where(User.email == email)
        user_res = await db.execute(user_stmt)
        user = user_res.scalar_one_or_none()

        if not user:
            user = User(username=username, email=email)
            db.add(user)
            await db.flush()  # Generates user.id

        # Link new OAuth account to user
        new_account = OAuthAccount(
            user_id=user.id,
            provider=provider_lower,
            provider_account_id=provider_account_id,
        )
        db.add(new_account)
        await db.commit()

    # -------------------------------------------------------------
    # Issue Session Token & Redirect to Frontend
    # -------------------------------------------------------------
    session_token = create_session_token(user.id)
    frontend_target = f"{settings.FRONTEND_URL.rstrip('/')}/"
    redirect_resp = RedirectResponse(url=frontend_target, status_code=status.HTTP_302_FOUND)
    redirect_resp.set_cookie(
        key=settings.SESSION_COOKIE_NAME,
        value=session_token,
        httponly=True,
        samesite="lax",
        max_age=settings.SESSION_EXPIRE_DAYS * 86400,
    )
    return redirect_resp


@router.post("/logout")
async def logout(response: Response):
    """Logs out by clearing the HTTP-only session cookie."""
    response.delete_cookie(
        key=settings.SESSION_COOKIE_NAME,
        httponly=True,
        samesite="lax",
    )
    return {"message": "Logged out successfully"}


@router.get("/me", response_model=UserResponse)
async def get_me(user: User = Depends(get_current_user)):
    """Returns currently authenticated user profile."""
    return user


class DevLoginRequest(BaseModel):
    email: Optional[EmailStr] = "dev@consensus.local"
    username: Optional[str] = "Developer"


@router.api_route("/dev-login", methods=["GET", "POST"])
async def dev_login(
    response: Response,
    payload: Optional[DevLoginRequest] = None,
    db: AsyncSession = Depends(get_db),
):
    """Local development/testing login endpoint.

    Finds or creates a test user and issues a valid signed session token/cookie
    without needing external OAuth credentials. Strictly disabled in production.
    """
    if settings.ENVIRONMENT != "development":
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Dev login is strictly disabled in production mode.",
        )

    email = payload.email if payload and payload.email else "dev@consensus.local"
    username = payload.username if payload and payload.username else "Developer"

    stmt = select(User).where(User.email == email)
    res = await db.execute(stmt)
    user = res.scalar_one_or_none()

    if not user:
        user = User(username=username, email=email)
        db.add(user)
        await db.commit()
        await db.refresh(user)

    token = create_session_token(user.id)
    response.set_cookie(
        key=settings.SESSION_COOKIE_NAME,
        value=token,
        httponly=True,
        samesite="lax",
        max_age=settings.SESSION_EXPIRE_DAYS * 86400,
    )

    return {
        "message": "Dev login successful",
        "session_token": token,
        "user": UserResponse.model_validate(user),
    }


class AdminLoginRequest(BaseModel):
    secret_key: str


@router.post("/admin-login")
async def admin_login(
    payload: AdminLoginRequest,
    response: Response,
    db: AsyncSession = Depends(get_db),
):
    """Secure direct login using ADMIN_SECRET_KEY.

    Provides a cryptographically safe backdoor for server operators and admins
    in both development and production.
    """
    if not settings.ADMIN_SECRET_KEY or payload.secret_key != settings.ADMIN_SECRET_KEY:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid admin credentials.",
        )

    admin_email = "admin@consensus.local"
    stmt = select(User).where(User.email == admin_email)
    res = await db.execute(stmt)
    user = res.scalar_one_or_none()

    if not user:
        user = User(username="Administrator", email=admin_email)
        db.add(user)
        await db.commit()
        await db.refresh(user)

    session_token = create_session_token(user.id)
    response.set_cookie(
        key=settings.SESSION_COOKIE_NAME,
        value=session_token,
        httponly=True,
        samesite="lax",
        max_age=settings.SESSION_EXPIRE_DAYS * 86400,
    )

    return {
        "message": "Admin authenticated successfully",
        "session_token": session_token,
        "user": UserResponse.model_validate(user),
    }
