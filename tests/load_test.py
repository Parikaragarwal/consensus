import asyncio
import json
import statistics
import time
import uuid

import httpx
import uvicorn
from sqlalchemy import select, text

from consensus.core.database import AsyncSessionLocal
from consensus.core.redis import redis_client
from consensus.main import app
from consensus.models.poll import Option, Poll
from consensus.models.user import User
from consensus.worker import flusher

TOTAL_CONCURRENT_REQUESTS = 500
CONCURRENCY_WORKERS = 50  # Simultaneous active worker coroutines


async def setup_benchmark_poll() -> tuple[uuid.UUID, list[uuid.UUID]]:
    """Creates a fresh test user and poll in PostgreSQL with pre-warmed Redis tallies."""
    poll_id = uuid.uuid4()
    user_id = uuid.uuid4()
    opt_a = uuid.uuid4()
    opt_b = uuid.uuid4()
    opt_c = uuid.uuid4()
    opt_d = uuid.uuid4()
    option_ids = [opt_a, opt_b, opt_c, opt_d]

    async with AsyncSessionLocal() as session:
        user = User(
            id=user_id,
            username=f"bench_admin_{uuid.uuid4().hex[:6]}",
            email=f"bench_{uuid.uuid4().hex[:6]}@example.com",
        )
        session.add(user)
        await session.commit()

        poll = Poll(
            id=poll_id,
            creator_id=user.id,
            title="Consensus High-Concurrency Load Benchmark",
            auth_required=False,
            allow_multiple=False,
            show_voters=False,
            is_active=True,
        )
        session.add(poll)
        for idx, opt_id in enumerate(option_ids):
            session.add(Option(id=opt_id, poll_id=poll_id, text=f"Candidate {chr(65 + idx)}", vote_count=0))
        await session.commit()

    # Pre-warm Redis hash
    await redis_client.hset(
        f"poll:{poll_id}:tally",
        mapping={str(oid): 0 for oid in option_ids},
    )

    return poll_id, option_ids


async def run_load_benchmark():
    print("=" * 70)
    print("   CONSENSUS ENGINE — HIGH-CONCURRENCY LOAD BENCHMARK")
    print("=" * 70)

    # 1. Setup Poll
    poll_id, option_ids = await setup_benchmark_poll()
    print(f"Target Poll ID: {poll_id}")
    print(f"Option Count  : {len(option_ids)}")
    print(f"Total Requests: {TOTAL_CONCURRENT_REQUESTS}")
    print(f"Concurrency   : {CONCURRENCY_WORKERS} simultaneous workers")
    print("-" * 70)

    # 2. Spin up Uvicorn in-process on port 8799
    port = 8799
    config = uvicorn.Config(
        app=app,
        host="127.0.0.1",
        port=port,
        log_level="error",
        access_log=False,
    )
    server = uvicorn.Server(config)
    server_task = asyncio.create_task(server.serve())
    await asyncio.sleep(1.0)

    latencies: list[float] = []
    status_codes: dict[int, int] = {}
    sem = asyncio.Semaphore(CONCURRENCY_WORKERS)

    # 3. Benchmark Worker
    async def worker(voter_idx: int, client: httpx.AsyncClient):
        target_option = option_ids[voter_idx % len(option_ids)]
        # Simulate distinct real-world client IPs and user-agents
        simulated_ip = f"198.51.{voter_idx // 250}.{voter_idx % 250}"
        headers = {
            "User-Agent": f"BenchVoter-{voter_idx}-{uuid.uuid4().hex[:6]}",
            "X-Forwarded-For": simulated_ip,
            "Content-Type": "application/json",
        }
        payload = {"option_ids": [str(target_option)]}

        async with sem:
            t0 = time.perf_counter()
            try:
                res = await client.post(
                    f"/api/v1/polls/{poll_id}/vote",
                    json=payload,
                    headers=headers,
                )
                elapsed_ms = (time.perf_counter() - t0) * 1000.0
                latencies.append(elapsed_ms)
                status_codes[res.status_code] = status_codes.get(res.status_code, 0) + 1
            except Exception as e:
                elapsed_ms = (time.perf_counter() - t0) * 1000.0
                latencies.append(elapsed_ms)
                status_codes[500] = status_codes.get(500, 0) + 1

    print("Firing burst requests at Redis ingestion layer...")
    overall_start = time.perf_counter()

    limits = httpx.Limits(max_keepalive_connections=50, max_connections=100)
    async with httpx.AsyncClient(base_url=f"http://127.0.0.1:{port}", limits=limits, timeout=10.0) as client:
        tasks = [worker(i, client) for i in range(TOTAL_CONCURRENT_REQUESTS)]
        await asyncio.gather(*tasks)

    overall_duration = time.perf_counter() - overall_start

    # Stop Uvicorn server
    server.should_exit = True
    await server_task

    # 4. Metrics Calculation
    rps = len(latencies) / overall_duration if overall_duration > 0 else 0
    latencies.sort()
    mean_lat = statistics.mean(latencies)
    median_lat = statistics.median(latencies)
    p95_lat = latencies[int(len(latencies) * 0.95)]
    p99_lat = latencies[int(len(latencies) * 0.99)]
    min_lat = min(latencies)
    max_lat = max(latencies)

    # 5. Verify Redis Ingestion Atomicity
    tallies = await redis_client.hgetall(f"poll:{poll_id}:tally")
    tally_counts = {k: int(v) for k, v in tallies.items()}
    total_redis_votes = sum(tally_counts.values())

    # 6. Verify Batch Flusher Single-Writer Consistency
    print("Draining dirty polls to PostgreSQL via Single-Writer Flusher...")
    flushed_count = await flusher.flush_once()

    async with AsyncSessionLocal() as session:
        stmt = select(Option).where(Option.poll_id == poll_id)
        db_res = await session.execute(stmt)
        pg_options = db_res.scalars().all()
        total_pg_votes = sum(opt.vote_count for opt in pg_options)

    # 7. Print Report
    print("\n" + "=" * 70)
    print("                        BENCHMARK RESULTS")
    print("=" * 70)
    print(f"Total Requests Completed : {len(latencies)} / {TOTAL_CONCURRENT_REQUESTS}")
    print(f"Total Time Taken         : {overall_duration:.3f} seconds")
    print(f"Throughput (RPS)         : {rps:.1f} req/sec")
    print("-" * 70)
    print("Status Code Distribution :")
    for code, count in sorted(status_codes.items()):
        print(f"  HTTP {code} : {count} ({count / len(latencies) * 100:.1f}%)")
    print("-" * 70)
    print("Latency Distribution (End-to-End HTTP + Redis Lua):")
    print(f"  Min Latency            : {min_lat:.2f} ms")
    print(f"  Mean Latency           : {mean_lat:.2f} ms")
    print(f"  Median (p50)           : {median_lat:.2f} ms")
    print(f"  95th Percentile (p95)  : {p95_lat:.2f} ms")
    print(f"  99th Percentile (p99)  : {p99_lat:.2f} ms")
    print(f"  Max Latency            : {max_lat:.2f} ms")
    print("-" * 70)
    print("Data Integrity Verification:")
    print(f"  Total Redis Votes      : {total_redis_votes} / {TOTAL_CONCURRENT_REQUESTS}")
    print(f"  Total PostgreSQL Votes : {total_pg_votes} / {TOTAL_CONCURRENT_REQUESTS}")
    print(f"  Flushed Polls Count    : {flushed_count}")

    assert total_redis_votes == TOTAL_CONCURRENT_REQUESTS, "Redis tally sum mismatch!"
    assert total_pg_votes == TOTAL_CONCURRENT_REQUESTS, "PostgreSQL tally sum mismatch!"
    print("\n>>> STATUS: 100% DATA ATOMICITY AND POSTGRES CONSISTENCY CONFIRMED <<<")
    print("=" * 70)


if __name__ == "__main__":
    asyncio.run(run_load_benchmark())
