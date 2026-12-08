<div align="center">

# 🧩 Consensus

### *Where fragmented opinions assemble into consensus.*

A high-concurrency, real-time polling and survey engine built with **100% async Python (FastAPI)**, **Redis Lua**, **PostgreSQL 16**, and **React + TypeScript** — engineered to survive sudden vote spikes without database lock contention.

[![Live Production](https://img.shields.io/badge/Live-consensus.parikar.in-F66151?style=for-the-badge&logo=googlechrome&logoColor=white)](https://consensus.parikar.in)
[![Python 3.12+](https://img.shields.io/badge/Python-3.12+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-Async_ASGI-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Redis](https://img.shields.io/badge/Redis_7-Atomic_Lua_%26_Pub%2FSub-DC382D?style=for-the-badge&logo=redis&logoColor=white)](https://redis.io/)
[![PostgreSQL 16](https://img.shields.io/badge/PostgreSQL_16-Amazon_RDS-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![AWS](https://img.shields.io/badge/AWS-EC2_%C2%B7_RDS_%C2%B7_ElastiCache-232F3E?style=for-the-badge&logo=amazonaws&logoColor=white)](https://aws.amazon.com/)

[🌐 Visit Live App](https://consensus.parikar.in) · [⚡ Architecture](#-the-engineering-journey) · [☁️ AWS Deployment](#-taking-it-to-production-on-aws) · [🛠️ Local Setup](#%EF%B8%8F-running-locally)

</div>

---

## ✨ What Is Consensus?

Most polling apps feel either like static web forms or buckle the moment hundreds of people vote at the exact same second. **Consensus** was built to solve both problems at once:

1. **Sub-Millisecond Concurrency Under the Hood:** Votes are ingested in memory via atomic **Redis Lua** scripts, broadcast at **60fps** over **Server-Sent Events (SSE)**, and persisted asynchronously to **PostgreSQL 16** through a **Write-Behind Batch Flusher**.
2. **Tactile, Living Interface on Top:** Instead of generic forms, creators configure rooms in a **3-Bay Flight Deck Cockpit**, share instant **QR Room Passes** with a fullscreen **Projector Mode**, and watch votes snap into a live **Interlocking Mosaic Quorum Strip**.

### 🎯 Core Capabilities

- 🎛️ **3-Bay Flight Deck Builder & Host Cockpit** (`/polls/new`, `/polls/:id/manage`)
  - **Governance Engine:** Tactile illuminated policy beacons for *Multi-Selection* (immutable once published to protect ledger integrity), *Voter Authentication* (OAuth-only vs. Guest Fingerprinting), *Public Audit Trail*, *Starts/Expires* scheduling windows, an instant *Open/Close Voting* switch, and a 2-step *Danger Zone* room deletion flow.
  - **Live Voter Simulator:** Interactive participant preview updating in real time as you author your room.
  - **Branded `<RoomSharePass />`:** SVG QR code (`qrcode.react`), short room ID chip, one-click link copy, and fullscreen **Projector Mode** for auditoriums and live events.
- 🗳️ **Magnetic Notch Ballot & Mutable Voting** (`/polls/:id`)
  - Voters can change their minds at any time—Consensus atomically swaps their previous choice for their new one without race conditions or tally drift.
  - Keyboard quick-vote (`1`–`9`) and `Q` shortcut for instant sharing.
- 📊 **Real-Time Analytics & Voter Audit Trail** (`/polls/:id/analytics`)
  - Live total votes, unique participant counts, proportional **Full Picture** breakdown, and a searchable, paginated **Voter Audit Log**.
- 📋 **Multi-Question Surveys** (`/surveys/new`, `/surveys/:id`)
  - Ordered poll groups sharing the exact same high-concurrency Redis pipeline.
- 🔐 **Multi-Provider OAuth2 / OIDC & Compliance**
  - Native Python `Authlib` authentication for **Google OIDC**, **GitHub OAuth2**, and **Shomei OIDC** (`auth.parikar.in`), backed by `/privacy` and `/terms` compliance pages.

---

## 🧠 The Engineering Journey

Building Consensus wasn't about wiring CRUD endpoints to a database—it was an exploration of **how high-concurrency systems behave under pressure** and what breaks first when you scale from 1 user to 1,000 simultaneous voters.

### 1. The Bottleneck: Write Amplification & PostgreSQL Row Locks
In a traditional polling backend, every `POST /vote` hits PostgreSQL directly:
`UPDATE options SET vote_count = vote_count + 1 WHERE id = ...`

When 500 people vote on the same option in the same second, PostgreSQL serializes all 500 transactions behind a single **row-level exclusive lock**. Connection pools saturate, tail latencies spike, and mutable vote-swaps risk deadlocks.

**What we chose instead:** **Decouple ingestion from persistence.**
```text
                        ┌──────────────────────────────────────────────┐
                        │           React + Vite Client                │
                        │   (rAF-Batched EventSource / SSE Consumer)   │
                        └───────┬──────────────────────────────▲───────┘
                                │ POST /api/v1/polls/:id/vote  │ text/event-stream
                                ▼                              │ (15s keepalive)
                 ┌──────────────────────────────┐              │
                 │     FastAPI + Uvicorn        │              │
                 │    (Async ASGI Event Loop)   │              │
                 └──────┬───────────────────────┘              │
                        │                                      │
         ┌──────────────┴──────────────┐                       │
         │ Atomic Fast Path (Lua)      │                       │
         ▼                             │                       │
┌─────────────────────────────────────────────┐                │
│                Redis 7 / Valkey             │                │
│ 1. Two-Tier Rate Limit (Token Bucket + ZSET)│                │
│ 2. Atomic Lua Vote / Swap (HINCRBY + HSET)  ├──────┐         │
│ 3. Dirty Set Marking (SADD polls:dirty)     │      │ PUBLISH │
└──────────────────────┬──────────────────────┘      ▼         │
                       │ Write-Behind Flush   ┌──────────────┐ │
                       │ (Every 5 seconds)    │Redis Pub/Sub ├─┘
                       ▼                      └──────────────┘
┌─────────────────────────────────────────────┐
│        Batch Flusher (Async Worker)         │
│  Drains polls:dirty -> Bulk SQL -> Clears   │
└──────────────────────┬──────────────────────┘
                       │ Bulk Async SQL (asyncpg)
                       ▼
┌─────────────────────────────────────────────┐
│               PostgreSQL 16                 │
│  (Users, OAuth, Surveys, Polls, Options,    │
│   VoteRecords — ACID Source of Truth)       │
└─────────────────────────────────────────────┘
```

### 2. Why Atomic Redis Lua Instead of `WATCH` / `MULTI`?
Supporting **mutable votes** (changing your vote from Option A to Option B) is notoriously tricky under concurrency. Optimistic locking (`WATCH`) retries repeatedly when a hot key is hammered by hundreds of voters.

Instead, `services/vote_engine.py` executes a **single atomic Lua script** (`LUA_VOTE_SCRIPT`) inside single-threaded Redis:
1. Validates the selected option(s) exist in `poll:{id}:tally`.
2. Checks `poll:{id}:choices` for the voter's prior choice (`user:<uuid>` or `fp:<sha256>`).
3. **Idempotent short-circuit:** If the voter clicked the exact same option again, it returns immediately (`no_op: true`) with zero mutations.
4. **Atomic swap:** Decrements old option(s) (`HINCRBY -1`), increments new option(s) (`HINCRBY +1`), updates `poll:{id}:choices` with a 30-day TTL, marks the poll in `polls:dirty`, stages the audit event in `poll:{id}:pending_records`, and `PUBLISH`es a live frame to `channel:poll:{id}`—all in **one round-trip**.

### 3. The Write-Behind `BatchFlusher` (Single-Writer Principle)
Every 5 seconds (`BATCH_FLUSH_INTERVAL_SECONDS`), an `asyncio` background worker (`worker/flusher.py`) pops dirty poll IDs from `polls:dirty` and drains them into PostgreSQL in **one ACID transaction** using a bulk `UPDATE options ... FROM (VALUES ...)` plus `vote_records` upserts (`ON CONFLICT DO NOTHING`).
- **Graceful Shutdown:** When `consensus.service` restarts or receives `SIGTERM`, FastAPI's `lifespan` hook drains any remaining dirty polls before closing connections—so zero votes are lost in transit.

### 4. Solving the "Campus Wi-Fi" Rate-Limit Problem
Naive IP-based rate limiting breaks in classrooms, offices, and conferences where hundreds of legitimate voters share a single NAT IP. We explored and implemented a **Two-Tier Rate Limiter** (`services/rate_limiter.py`):
- **Tier 1 — Per-Identity Atomic Lua Token Bucket:** Keyed by `user:{uuid}` or salted SHA-256 fingerprint (`IP + User-Agent + Salt + Poll_ID`), giving each participant a burst capacity of 5 votes refilling at 1 token/sec.
- **Tier 2 — Per-IP Sliding Window (`ZSET`):** A `ZREMRANGEBYSCORE` $\rightarrow$ `ZCARD` $\rightarrow$ `ZADD` $\rightarrow$ `EXPIRE` network guardrail (60 req / 60s) to stop raw flood attacks.

### 5. Why Server-Sent Events (SSE) + `requestAnimationFrame` Instead of WebSockets?
Live poll tallies are strictly **unidirectional** (server $\rightarrow$ client). Using standard HTTP `text/event-stream`:
- Works cleanly through reverse proxies and firewalls without WebSocket upgrade fragility.
- Gives us free browser-native reconnection via `EventSource`.
- Uses a Redis Pub/Sub backplane (`sse/manager.py`) so multiple Uvicorn workers stay in sync, with bounded `asyncio.Queue(maxsize=100)` per client so a slow consumer never leaks server memory.
- On the client, `usePollStream.ts` buffers incoming `tally_update` frames and flushes only the latest state inside `requestAnimationFrame`, keeping animations locked at **60fps** even during heavy vote bursts.

---

<details>
<summary><strong>📐 Deep-Dive Reference: Database Schema, Redis Keyspace & API Endpoints</strong> (Click to expand)</summary>

### PostgreSQL 16 Schema (`backend/src/consensus/models/`)
| Table | Key Columns & Invariants | Purpose |
| :--- | :--- | :--- |
| `users` | `id` (UUID PK), `username`, `email` (UNIQUE, indexed), `created_at` | Authenticated accounts |
| `oauth_accounts` | `id`, `user_id` (FK CASCADE), `provider`, `provider_account_id`, `UNIQUE(provider, provider_account_id)` | Links Google, GitHub & Shomei OIDC |
| `surveys` | `id`, `creator_id` (FK CASCADE), `title`, `description`, `created_at` | Parent container for multi-question surveys |
| `polls` | `id`, `creator_id`, `survey_id` (FK SET NULL), `position`, `title`, `auth_required`, `allow_multiple`, `show_voters`, `is_active`, `starts_at`, `expires_at` | Poll metadata, schedule & governance rules |
| `options` | `id`, `poll_id` (FK CASCADE), `text`, `vote_count` (updated exclusively by `BatchFlusher`) | Choices & durable vote counts |
| `vote_records` | `id`, `poll_id`, `option_id`, `user_id` (nullable), `voter_hash` (nullable), `created_at` | Durable audit trail & voting history |

**Database-Level Invariants on `vote_records`:**
- **XOR Check Constraint:** `CHECK ((user_id IS NOT NULL AND voter_hash IS NULL) OR (user_id IS NULL AND voter_hash IS NOT NULL))` guarantees mutual exclusivity between authenticated and guest votes.
- **Partial Unique Indexes:** `UNIQUE (poll_id, option_id, user_id) WHERE user_id IS NOT NULL` and `UNIQUE (poll_id, option_id, voter_hash) WHERE voter_hash IS NOT NULL`.

### Redis In-Memory Keyspace
| Key Pattern | Type | TTL | Purpose |
| :--- | :--- | :--- | :--- |
| `poll:{id}:tally` | `HASH` | Persistent | `{option_id: count}` updated atomically via `HINCRBY` |
| `poll:{id}:choices` | `HASH` | 30 days | `{voter_key: JSON_option_ids}` for atomic swaps & unique voter counts |
| `polls:dirty` | `SET` | Persistent | Poll IDs queued for the next `BatchFlusher` cycle |
| `poll:{id}:pending_records` | `HASH` | Cleared on flush | Staged vote events for ACID `vote_records` upserts |
| `rate_limit:{identity_key}` | `HASH` | `ceil(cap/rate)+60s` | Per-identity Lua Token Bucket |
| `ip_rate_limit:{ip}` | `ZSET` | 60s | Per-IP sliding-window flood protection |
| `channel:poll:{id}` | `PUB/SUB` | Ephemeral | Multi-worker live tally broadcast channel |

### API Surface
- **Health:** `GET /ping`, `GET /health`
- **Auth (`/auth`):** `GET /auth/login/{provider}`, `GET /auth/callback/{provider}`, `GET /auth/me`, `POST /auth/logout`, `GET /auth/dev-login` (dev only), `POST /auth/admin-login`
- **Polls (`/api/v1/polls`):** `POST ""`, `GET /user/me`, `GET /{id}`, `PATCH /{id}`, `PATCH /{id}/status`, `DELETE /{id}`, `POST /{id}/vote`, `GET /{id}/analytics`, `GET /{id}/stream` (SSE)
- **Surveys (`/api/v1/surveys`):** `POST ""`, `GET /{id}`
- **Users (`/api/v1/users`):** `GET /me/history`

</details>

---

## ☁️ Taking It to Production on AWS

Deploying Consensus live at **[https://consensus.parikar.in](https://consensus.parikar.in)** in `ap-southeast-2` (Sydney) was a hands-on dive into real-world AWS infrastructure, Linux networking, and FinOps cost discipline.

### 🏗️ Cloud Topology (`vpc-0edf33ccaad7c7bc5`)
- **Compute (`EC2 t3.micro` · Ubuntu 24.04 LTS · 15 GiB `gp3`):**
  - *Lesson learned:* `npm run build` and `uv sync` on a 1 GiB RAM `t3.micro` can easily OOM-kill Vite/tsc. Adding a persistent **1 GiB `/swapfile`** in `/etc/fstab` gave builds rock-solid memory headroom.
- **Managed Database (`Amazon RDS` · PostgreSQL 16 `db.t4g.micro`):**
  - Runs in a private VPC subnet, completely unreachable from the public internet.
- **Managed Cache (`Amazon ElastiCache` · Valkey / Redis `cache.t4g.micro`):**
  - Handles low-latency Lua vote-swapping, rate limiting, and Pub/Sub inside the same private VPC.

### 🔒 Network Isolation, Systemd & Caddy
- **Zero Public Database Exposure (`sg-0f315aa94a6c35ce3`):** Only ports `80`, `443`, and `22` are open to ingress. Ports `5432` (RDS) and `6379` (ElastiCache) block `0.0.0.0/0` and accept traffic **exclusively** from the EC2 Security Group.
- **Caddy Reverse Proxy (`/etc/caddy/Caddyfile`):** Terminates automatic Let's Encrypt TLS for `consensus.parikar.in`, serves `frontend/dist` directly (`try_files {path} /index.html`), and proxies `/api/*`, `/auth/*`, `/ping`, `/health`, and long-lived SSE streams to Uvicorn (`127.0.0.1:8000 --workers 2`).
- **Default Filesystem ACLs:** Setting `setfacl -d -m u:caddy:rX` on `frontend/` ensures every fresh `npm run build` is immediately readable by Caddy without manual file copying or proxy reloads.
- **OAuth Production Callbacks:** Registered `https://consensus.parikar.in/auth/callback/{provider}` across Google, GitHub, and Shomei OIDC using `Secure`, `HttpOnly`, `SameSite=Lax` cookies.

### 🔄 One-Push CI/CD (GitHub Actions)
- **CI (`.github/workflows/ci.yml`):** On every push/PR to `main`, GitHub spins up ephemeral `postgres:16-alpine` and `redis:7-alpine` test containers to run `uv run pytest -v` (`test_vote_atomicity.py`), alongside a Node 22 job running `npm ci && npm run build` (`tsc -b && vite build`).
- **CD (`.github/workflows/deploy.yml`):** Automatically triggers once CI passes on `main`, SSHes into EC2, pulls `main`, syncs `uv`, runs passwordless `sudo systemctl restart consensus` (via `/etc/sudoers.d/consensus-deploy`), rebuilds `frontend/dist`, and polls `https://consensus.parikar.in/health` until healthy.

### 💸 FinOps Guardrail ($0.00 Target Cost)
- Configured **Amazon EventBridge Scheduler + AWS Lambda (`boto3`)** to automatically stop idle EC2 and RDS instances during off-hours, paired with AWS Free Plan credit limits and budget alerts.

---

## 🛠️ Running Locally

### Prerequisites
- Docker & Docker Compose
- Python 3.12+ with [`uv`](https://docs.astral.sh/uv/)
- Node.js 20+ & `npm`

```bash
# 1. Start local PostgreSQL 16 & Redis 7
docker compose up -d

# 2. Create a root .env file (all .env* files are gitignored)
cat << 'EOF' > .env
DATABASE_URL=postgresql+asyncpg://postgres:postgres@localhost:5432/consensus
REDIS_URL=redis://localhost:6379/0
FINGERPRINT_SALT=your-32-char-local-salt
SECRET_KEY=your-32-char-local-session-secret
ENVIRONMENT=development
APP_BASE_URL=http://localhost:8000
FRONTEND_URL=http://localhost:5173
VITE_API_URL=http://localhost:8000
EOF

# 3. Start Backend API (Terminal 1)
cd backend && uv sync && uv run uvicorn consensus.main:app --reload --host 0.0.0.0 --port 8000

# 4. Start Frontend Dev Server (Terminal 2)
cd frontend && npm install && npm run dev
```

### Verification & Benchmarks
```bash
# Run atomicity, vote-swap, and batch-flusher integration tests
cd backend && uv run pytest -v

# Run concurrent burst benchmark
cd backend && uv run python tests/load_test.py

# Verify production TypeScript + Vite build
cd frontend && npm run build
```

---

<div align="center">
  Built by <a href="https://github.com/Parikaragarwal"><strong>Parikar Agarwal</strong></a> · Deployed at <a href="https://consensus.parikar.in"><strong>consensus.parikar.in</strong></a>
</div>
