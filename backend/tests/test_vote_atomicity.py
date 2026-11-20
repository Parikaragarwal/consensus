import asyncio
import json
import uuid
import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import select, text

from consensus.core.database import AsyncSessionLocal
from consensus.core.redis import redis_client
from consensus.core.security import create_session_token
from consensus.main import app
from consensus.models.poll import Option, Poll, VoteRecord
from consensus.models.user import User
from consensus.worker import flusher


@pytest.fixture(autouse=True)
async def cleanup_db_and_redis():
    """Cleans up Redis keys after each test."""
    yield
    keys = await redis_client.keys("poll:*")
    if keys:
        await redis_client.delete(*keys)
    p_keys = await redis_client.keys("polls:*")
    if p_keys:
        await redis_client.delete(*p_keys)
    t_keys = await redis_client.keys("token_bucket:*")
    if t_keys:
        await redis_client.delete(*t_keys)


async def create_test_user_and_token(username: str) -> tuple[User, str]:
    user_id = uuid.uuid4()
    unique_email = f"{username}_{uuid.uuid4().hex[:8]}@example.com"
    async with AsyncSessionLocal() as session:
        user = User(id=user_id, username=username, email=unique_email)
        session.add(user)
        await session.commit()
        await session.refresh(user)

    token = create_session_token(user_id=user.id)
    return user, token


async def create_test_poll(
    creator_id: uuid.UUID,
    title: str = "Atomicity Test Poll",
    option_texts: list[str] = ["Option Alpha", "Option Beta", "Option Gamma"],
    show_voters: bool = False,
    allow_multiple: bool = False,
) -> tuple[uuid.UUID, list[uuid.UUID]]:
    poll_id = uuid.uuid4()
    option_ids = [uuid.uuid4() for _ in option_texts]

    async with AsyncSessionLocal() as session:
        poll = Poll(
            id=poll_id,
            creator_id=creator_id,
            title=title,
            auth_required=False,
            allow_multiple=allow_multiple,
            show_voters=show_voters,
            is_active=True,
        )
        session.add(poll)
        for opt_id, opt_text in zip(option_ids, option_texts):
            option = Option(id=opt_id, poll_id=poll_id, text=opt_text, vote_count=0)
            session.add(option)
        await session.commit()

    # Pre-warm Redis tally hash
    await redis_client.hset(
        f"poll:{poll_id}:tally",
        mapping={str(opt_id): 0 for opt_id in option_ids},
    )

    return poll_id, option_ids


@pytest.mark.asyncio
async def test_concurrent_votes_atomicity():
    """Spawns 20 concurrent voters casting votes across 2 options.

    Verifies zero race conditions, exact tally sums, and dirty set marking.
    """
    admin_user, _ = await create_test_user_and_token("admin_concurrent")
    poll_id, option_ids = await create_test_poll(
        admin_user.id,
        option_texts=["Option 1", "Option 2"],
    )

    num_voters = 20
    transport = ASGITransport(app=app)

    async def cast_single_vote(voter_idx: int):
        target_option = option_ids[voter_idx % len(option_ids)]
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            headers = {"User-Agent": f"VoterClient-{voter_idx}-{uuid.uuid4().hex}"}
            res = await client.post(
                f"/api/v1/polls/{poll_id}/vote",
                json={"option_ids": [str(target_option)]},
                headers=headers,
            )
            return res.status_code, res.json()

    tasks = [cast_single_vote(i) for i in range(num_voters)]
    results = await asyncio.gather(*tasks)

    for status_code, body in results:
        assert status_code == 200, f"Vote failed with response: {body}"
        assert body["poll_id"] == str(poll_id)

    # Verify Redis tallies
    tallies = await redis_client.hgetall(f"poll:{poll_id}:tally")
    tally_counts = {k: int(v) for k, v in tallies.items()}
    total_votes = sum(tally_counts.values())

    assert total_votes == num_voters, f"Expected {num_voters} total votes, got {total_votes}"
    for opt_id in option_ids:
        assert tally_counts[str(opt_id)] == num_voters // len(option_ids)

    # Verify poll is marked in polls:dirty
    is_dirty = await redis_client.sismember("polls:dirty", str(poll_id))
    assert is_dirty, "Poll was not marked in polls:dirty"


@pytest.mark.asyncio
async def test_vote_swap_atomicity():
    """Verifies that changing a vote atomically decrements the old choice and

    increments the new choice without leaking or duplicating votes.
    """
    admin_user, _ = await create_test_user_and_token("admin_swap")
    poll_id, option_ids = await create_test_poll(admin_user.id)
    opt_a, opt_b, opt_c = option_ids

    transport = ASGITransport(app=app)
    voter_headers = {"User-Agent": f"SwapTestVoter-{uuid.uuid4().hex}"}

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # 1. Vote for Option A
        res1 = await client.post(
            f"/api/v1/polls/{poll_id}/vote",
            json={"option_ids": [str(opt_a)]},
            headers=voter_headers,
        )
        assert res1.status_code == 200
        data1 = res1.json()
        assert data1["is_swap"] is False
        assert data1["live_tallies"][str(opt_a)] == 1
        assert data1["live_tallies"][str(opt_b)] == 0
        assert data1["total_votes"] == 1

        # 2. Swap vote to Option B
        res2 = await client.post(
            f"/api/v1/polls/{poll_id}/vote",
            json={"option_ids": [str(opt_b)]},
            headers=voter_headers,
        )
        assert res2.status_code == 200
        data2 = res2.json()
        assert data2["is_swap"] is True
        assert data2["live_tallies"][str(opt_a)] == 0
        assert data2["live_tallies"][str(opt_b)] == 1
        assert data2["total_votes"] == 1

        # 3. Swap vote to Option C
        res3 = await client.post(
            f"/api/v1/polls/{poll_id}/vote",
            json={"option_ids": [str(opt_c)]},
            headers=voter_headers,
        )
        assert res3.status_code == 200
        data3 = res3.json()
        assert data3["is_swap"] is True
        assert data3["live_tallies"][str(opt_a)] == 0
        assert data3["live_tallies"][str(opt_b)] == 0
        assert data3["live_tallies"][str(opt_c)] == 1
        assert data3["total_votes"] == 1

        # 4. Vote for Option C again (idempotent vote)
        res4 = await client.post(
            f"/api/v1/polls/{poll_id}/vote",
            json={"option_ids": [str(opt_c)]},
            headers=voter_headers,
        )
        assert res4.status_code == 200
        data4 = res4.json()
        assert data4["is_swap"] is False
        assert data4["live_tallies"][str(opt_c)] == 1
        assert data4["total_votes"] == 1


@pytest.mark.asyncio
async def test_batch_flusher_consistency():
    """Verifies that the BatchFlusher drains dirty polls and accurately updates

    PostgreSQL option counts and vote_records in an ACID transaction.
    """
    admin_user, _ = await create_test_user_and_token("admin_flush")
    voter_user, voter_token = await create_test_user_and_token("voter_alice")
    poll_id, option_ids = await create_test_poll(admin_user.id)
    opt_a, opt_b, _ = option_ids

    transport = ASGITransport(app=app)
    auth_headers = {"Authorization": f"Bearer {voter_token}"}

    # Cast authenticated vote for Option A
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            f"/api/v1/polls/{poll_id}/vote",
            json={"option_ids": [str(opt_a)]},
            headers=auth_headers,
        )
        assert res.status_code == 200

    # Ensure Redis has recorded it
    assert await redis_client.sismember("polls:dirty", str(poll_id))

    # Trigger flusher batch cycle
    await flusher.flush_once()

    # Verify polls:dirty is cleared
    assert not await redis_client.sismember("polls:dirty", str(poll_id))

    # Verify PostgreSQL options table has updated vote_count
    async with AsyncSessionLocal() as session:
        stmt = select(Option).where(Option.poll_id == poll_id)
        res = await session.execute(stmt)
        options = {str(opt.id): opt.vote_count for opt in res.scalars().all()}
        assert options[str(opt_a)] == 1
        assert options[str(opt_b)] == 0

        # Verify PostgreSQL vote_records audit log contains alice's vote
        vr_stmt = select(VoteRecord).where(VoteRecord.poll_id == poll_id)
        vr_res = await session.execute(vr_stmt)
        records = vr_res.scalars().all()
        assert len(records) == 1
        assert records[0].user_id == voter_user.id
        assert records[0].option_id == opt_a


@pytest.mark.asyncio
async def test_analytics_and_history_endpoints():
    """Verifies the GET /api/v1/polls/{id}/analytics and GET /api/v1/users/me/history

    endpoints including privacy protection when show_voters is True.
    """
    admin_user, admin_token = await create_test_user_and_token("admin_analytics")
    voter_user, voter_token = await create_test_user_and_token("bob_voter")
    
    poll_id, option_ids = await create_test_poll(
        admin_user.id,
        title="Privacy & Analytics Poll",
        show_voters=True,
    )
    opt_a, opt_b, _ = option_ids
    transport = ASGITransport(app=app)
    auth_headers = {"Authorization": f"Bearer {voter_token}"}

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Cast vote as bob
        await client.post(
            f"/api/v1/polls/{poll_id}/vote",
            json={"option_ids": [str(opt_a)]},
            headers=auth_headers,
        )

        # Flush to DB so vote_records are committed
        await flusher.flush_once()

        # Query analytics endpoint
        analytics_res = await client.get(f"/api/v1/polls/{poll_id}/analytics")
        assert analytics_res.status_code == 200
        an_data = analytics_res.json()

        assert an_data["poll_id"] == str(poll_id)
        assert an_data["total_votes"] == 1
        assert an_data["show_voters"] is True
        assert len(an_data["voters"]) == 1
        assert an_data["voters"][0]["username"] == voter_user.username
        assert an_data["voters"][0]["option_id"] == str(opt_a)

        # Verify percentage calculation
        opt_a_stats = next(o for o in an_data["options"] if o["id"] == str(opt_a))
        opt_b_stats = next(o for o in an_data["options"] if o["id"] == str(opt_b))
        assert opt_a_stats["vote_count"] == 1
        assert opt_a_stats["percentage"] == 100.0
        assert opt_b_stats["vote_count"] == 0
        assert opt_b_stats["percentage"] == 0.0

        # Query user history endpoint
        history_res = await client.get("/api/v1/users/me/history", headers=auth_headers)
        assert history_res.status_code == 200
        hist_data = history_res.json()
        assert hist_data["user_id"] == str(voter_user.id)
        assert hist_data["total_votes_cast"] == 1
        assert hist_data["history"][0]["poll_id"] == str(poll_id)
        assert hist_data["history"][0]["poll_title"] == "Privacy & Analytics Poll"
        assert hist_data["history"][0]["option_id"] == str(opt_a)

    # 2. Test Private Poll: show_voters = False (creator CAN see votes, public CANNOT)
    poll_priv_id, priv_option_ids = await create_test_poll(
        admin_user.id,
        title="Private Votes Poll",
        show_voters=False,
    )
    p_opt_a, p_opt_b, _ = priv_option_ids
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Voter casts vote on private poll
        await client.post(
            f"/api/v1/polls/{poll_priv_id}/vote",
            json={"option_ids": [str(p_opt_a)]},
            headers=auth_headers,
        )
        await flusher.flush_once()

        # A: Public / Anonymous client checks analytics -> voters must be None
        anon_res = await client.get(f"/api/v1/polls/{poll_priv_id}/analytics")
        assert anon_res.status_code == 200
        assert anon_res.json()["show_voters"] is False
        assert anon_res.json()["voters"] is None

        # B: Another non-creator voter checks analytics -> voters must be None
        non_creator_res = await client.get(f"/api/v1/polls/{poll_priv_id}/analytics", headers=auth_headers)
        assert non_creator_res.status_code == 200
        assert non_creator_res.json()["voters"] is None

        # C: Poll CREATOR checks analytics -> creator CAN see voters list!
        creator_res = await client.get(f"/api/v1/polls/{poll_priv_id}/analytics", headers=admin_headers)
        assert creator_res.status_code == 200
        creator_data = creator_res.json()
        assert creator_data["show_voters"] is False
        assert creator_data["voters"] is not None
        assert len(creator_data["voters"]) == 1
        assert creator_data["voters"][0]["username"] == voter_user.username
        assert creator_data["voters"][0]["option_id"] == str(p_opt_a)
