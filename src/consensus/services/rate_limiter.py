import math
import time
import uuid
from typing import Optional

from fastapi import Depends, HTTPException, Request, status
from redis.asyncio import Redis

from consensus.core.config import settings
from consensus.core.redis import get_redis


def get_client_ip(request: Request) -> str:
    """Extract real client IP address handling reverse proxies."""
    forwarded_for = request.headers.get("x-forwarded-for")
    if forwarded_for:
        return forwarded_for.split(",")[0].strip()
    if request.client and request.client.host:
        return request.client.host
    return "127.0.0.1"


LUA_TOKEN_BUCKET = """
-- KEYS[1]: rate_limit:{identity_key}
-- ARGV[1]: capacity (max burst tokens)
-- ARGV[2]: refill_rate (tokens per second)
-- ARGV[3]: cost (tokens required for this request)
-- ARGV[4]: now (current timestamp in seconds)
-- ARGV[5]: ttl (seconds to keep key in Redis)

local key = KEYS[1]
local capacity = tonumber(ARGV[1])
local refill_rate = tonumber(ARGV[2])
local cost = tonumber(ARGV[3])
local now = tonumber(ARGV[4])
local ttl = tonumber(ARGV[5])

local data = redis.call("HMGET", key, "tokens", "last_updated")
local tokens = tonumber(data[1])
local last_updated = tonumber(data[2])

if tokens == nil then
    tokens = capacity
    last_updated = now
else
    local elapsed = math.max(0, now - last_updated)
    tokens = math.min(capacity, tokens + (elapsed * refill_rate))
    last_updated = now
end

if tokens >= cost then
    tokens = tokens - cost
    redis.call("HMSET", key, "tokens", tokens, "last_updated", last_updated)
    redis.call("EXPIRE", key, ttl)
    return {1, tokens, 0}
else
    local needed = cost - tokens
    local retry_after = math.ceil(needed / refill_rate)
    redis.call("HMSET", key, "tokens", tokens, "last_updated", last_updated)
    redis.call("EXPIRE", key, ttl)
    return {0, tokens, retry_after}
end
"""


class TokenBucketRateLimiter:
    """Token Bucket / Leaky Bucket Meter implemented via atomic Redis Lua script.

    Keyed by voter identity (user_id or fingerprint) rather than raw IP.
    This solves the NAT/Campus Wi-Fi problem (students on same router do not
    exhaust each other's buckets) and prevents 60-req micro-bursts by enforcing
    a strict burst capacity (e.g. 5 tokens) that refills smoothly.
    """

    def __init__(
        self,
        capacity: Optional[int] = None,
        refill_rate: Optional[float] = None,
        key_prefix: str = "rate_limit",
    ):
        self.capacity = capacity or settings.RATE_LIMIT_BURST_CAPACITY
        self.refill_rate = refill_rate or settings.RATE_LIMIT_REFILL_RATE
        self.key_prefix = key_prefix
        self._script_cache = None

    async def check(
        self,
        redis: Redis,
        identity_key: str,
        cost: int = 1,
    ) -> None:
        """Atomically evaluates whether the voter's bucket has enough tokens."""
        now = time.time()
        # TTL: time to refill completely from 0 + buffer
        ttl = math.ceil(self.capacity / self.refill_rate) + 60
        key = f"{self.key_prefix}:{identity_key}"

        if self._script_cache is None:
            self._script_cache = redis.register_script(LUA_TOKEN_BUCKET)

        res = await self._script_cache(
            keys=[key],
            args=[
                str(self.capacity),
                str(self.refill_rate),
                str(cost),
                str(now),
                str(ttl),
            ],
        )

        allowed, remaining_tokens, retry_after = res[0], res[1], res[2]

        if allowed == 0:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Rate limit exceeded. Maximum burst capacity is {self.capacity} votes. Please wait {retry_after}s.",
                headers={"Retry-After": str(retry_after)},
            )


class SlidingWindowRateLimiter:
    """Sliding-window rate limiter implemented with Redis Sorted Sets (ZSET).

    Retained for general network safety-net limits.
    """

    def __init__(
        self,
        max_requests: Optional[int] = None,
        window_seconds: Optional[int] = None,
        key_prefix: str = "rate_limit_net",
    ):
        self.max_requests = max_requests or settings.RATE_LIMIT_MAX_REQUESTS
        self.window_seconds = window_seconds or settings.RATE_LIMIT_WINDOW_SECONDS
        self.key_prefix = key_prefix

    async def __call__(
        self,
        request: Request,
        redis: Redis = Depends(get_redis),
    ) -> None:
        client_ip = get_client_ip(request)
        key = f"{self.key_prefix}:{client_ip}"
        now = time.time()
        window_start = now - self.window_seconds

        async with redis.pipeline(transaction=True) as pipe:
            pipe.zremrangebyscore(key, 0, window_start)
            pipe.zcard(key)
            results = await pipe.execute()

        current_count = results[1]

        if current_count >= self.max_requests:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Network rate limit exceeded. Max {self.max_requests} requests per {self.window_seconds}s.",
                headers={"Retry-After": str(self.window_seconds)},
            )

        member = f"{now}:{uuid.uuid4().hex[:6]}"
        async with redis.pipeline(transaction=True) as pipe:
            pipe.zadd(key, {member: now})
            pipe.expire(key, self.window_seconds + 5)
            await pipe.execute()


# Pre-configured instances
token_bucket_limiter = TokenBucketRateLimiter()
rate_limiter = token_bucket_limiter  # Default vote rate limiter
network_limiter = SlidingWindowRateLimiter()
