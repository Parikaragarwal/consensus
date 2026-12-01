# Consensus

**High-Concurrency, Real-Time Polling & Quorum Engine**

> **Live Production:** [https://consensus.parikar.in](https://consensus.parikar.in)  
> **Repository:** [`git@github.com:Parikaragarwal/consensus.git`](https://github.com/Parikaragarwal/consensus)

Consensus is a full-stack, event-driven polling and survey platform engineered in **100% native async Python (FastAPI)** and **React + TypeScript**. Its core architectural goal is eliminating **write amplification and PostgreSQL row-lock contention during sudden vote spikes** by decoupling sub-millisecond in-memory vote ingestion (Redis + Lua) from durable relational persistence (PostgreSQL 16 via a Write-Behind Batch Flusher) and streaming live tallies at 60fps over Server-Sent Events (SSE).

---

## Table of Contents

- [Key Features](#key-features)
- [System Design & Engineering Choices](#system-design--engineering-choices)
- [Production Deployment & Cloud Architecture (AWS)](#production-deployment--cloud-architecture-aws)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Local Development Setup](#local-development-setup)
- [Testing & Verification](#testing--verification)

---

## Key Features

### 1. 3-Bay Flight Deck Poll Builder & Host Cockpit
- **Creation (`/polls/new`) & Management (`/polls/:id/manage`):** A symmetric 3-bay desktop cockpit (collapsing cleanly on mobile) featuring:
  - **Left Wing (Governance Engine):** Tactile illuminated policy beacons for **Multi-Selection** (locked post-publish to preserve ledger integrity), **Voter Authentication** (OAuth-only vs. Guest Fingerprinting), **Public Audit Trail**, scheduled **Start/Expiration Time Windows**, an instant **Open/Close Voting** switch, and a 2-step **Danger Zone** room deletion control.
  - **Center Console (Ballot Assembly):** Room title, markdown-ready voter briefing, and 2–50 reorderable voting choices.
  - **Right Wing (Live Voter Simulator & Room Pass):** Real-time interactive ballot preview paired with a branded `<RoomSharePass />` (SVG QR code, short room ID, one-click link copy, and fullscreen **Projector Mode** with live vote count).

### 2. Magnetic Notch Ballot & Interlocking Mosaic Quorum Strip (`/polls/:id`)
- **Interlocking Mosaic Quorum Strip:** A top proportional 6px bar driven by live SSE tallies showing real-time option shares.
- **Mutable Votes (Zero-Race Vote Swapping):** Voters can change their selection at any time without duplicate counting or race conditions.
- **Keyboard Quick-Vote & Share Shortcuts:** Number keys `1`–`9` cast votes directly; `Q` opens the Room Share Pass.

### 3. Real-Time Analytics & Voter Audit Trail (`/polls/:id/analytics`)
- Live Redis-backed total votes and unique voter counts (`poll:{id}:choices` + PostgreSQL fallback).
- **The Full Picture** proportional distribution bar and per-option breakdown.
- Searchable, paginated **Voter Audit Table** (visible when `show_voters` is enabled or to the poll creator).

### 4. Multi-Question Surveys (`/surveys/new`, `/surveys/:id`)
- Groups ordered polls under a parent survey container (`surveys` -> `polls`), running every question through the same Redis atomic voting pipeline.

### 5. Multi-Provider OAuth2 / OIDC Authentication
- Native Python `Authlib` integration supporting **Google OIDC**, **GitHub OAuth2**, and **Shomei OIDC** (`auth.parikar.in`), issuing signed `HttpOnly` session cookies (`itsdangerous`).

---

## System Design & Engineering Choices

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
│                Redis 7 Layer                │                │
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

### Why These Choices Matter

1. **Zero-DB-Lock Fast Path via Atomic Redis Lua (`services/vote_engine.py`):**
   - Votes never hit PostgreSQL directly on the request path.
   - A single atomic **Redis Lua script** inspects `poll:{id}:choices` for a voter's prior choice, returns early on idempotent repeats, decrements old option(s) and increments new option(s) in `poll:{id}:tally` (`HINCRBY`), stores the new selection with a 30-day TTL, marks the poll in `polls:dirty`, stages the audit event in `poll:{id}:pending_records`, and `PUBLISH`es a tally frame to `channel:poll:{id}`.
   - Because Redis executes Lua scripts atomically on a single thread, concurrent vote-swaps cannot interleave or corrupt tallies.

2. **Write-Behind Cache Pattern (`worker/flusher.py`):**
   - An `asyncio` background worker wakes every `BATCH_FLUSH_INTERVAL_SECONDS` (default `5s`), pops dirty poll IDs from `polls:dirty`, and persists them to PostgreSQL in a single ACID transaction using bulk `UPDATE options AS o SET vote_count = v.cnt FROM (VALUES ...)` plus `vote_records` upserts (`ON CONFLICT DO NOTHING`).
   - On `SIGTERM` / shutdown, FastAPI's `lifespan` manager drains remaining dirty polls before closing database and Redis pools.

3. **Two-Tier Rate Limiting (`services/rate_limiter.py`):**
   - **Per-Identity Atomic Lua Token Bucket** (`rate_limit:{identity_key}`): Keyed by `user:{uuid}` or salted SHA-256 fingerprint (`IP + User-Agent + Salt + Poll_ID`) rather than raw IP alone—solving the Campus/Office NAT problem where users behind one router would otherwise exhaust each other's quota.
   - **Per-IP Sliding Window (`ZSET`)**: Uses `ZREMRANGEBYSCORE` -> `ZCARD` -> `ZADD` -> `EXPIRE` as a network-level flood guardrail.

4. **Server-Sent Events (SSE) + `requestAnimationFrame` Batching (`api/sse.py`, `sse/manager.py`, `usePollStream.ts`):**
   - **Why SSE over WebSockets?** Live poll tallies are strictly server-to-client unidirectional broadcasts. Standard `EventSource` over HTTP works seamlessly through reverse proxies, supports native automatic reconnection, and avoids bidirectional socket state overhead.
   - **Multi-Worker Fanout:** A dedicated Redis Pub/Sub subscriber (`psubscribe("channel:poll:*")`) pushes frames into per-client bounded `asyncio.Queue` instances (dropping frames if a slow consumer fills its queue to prevent memory leaks).
   - **60fps Client Rendering:** On the frontend, `usePollStream.ts` buffers incoming `tally_update` events and flushes only the latest frame inside `requestAnimationFrame`, eliminating React layout thrash during vote bursts.

5. **Database-Level Integrity (`models/poll.py`):**
   - `vote_records` enforces mutual exclusivity between authenticated and anonymous votes at the PostgreSQL DDL level using an XOR `CheckConstraint`:
     `((user_id IS NOT NULL AND voter_hash IS NULL) OR (user_id IS NULL AND voter_hash IS NOT NULL))`
   - Backed by PostgreSQL **partial unique indexes** on `(poll_id, option_id, user_id) WHERE user_id IS NOT NULL` and `(poll_id, option_id, voter_hash) WHERE voter_hash IS NOT NULL`.

---

## Production Deployment & Cloud Architecture (AWS)

**Target Production Domain:** [https://consensus.parikar.in](https://consensus.parikar.in)

### 1. Cloud Topology & Compute (AWS)
- **Compute Host:** AWS EC2 (`t3.micro`, Ubuntu 24.04 LTS, 15 GiB `gp3` EBS root volume) configured with a persistent 1 GiB `/swapfile` (`fstab`) to guarantee memory headroom during frontend builds and dependency resolution.
- **Managed Relational Database:** Amazon RDS for PostgreSQL (`db.t4g.micro` / `db.t3.micro`) hosting the persistent relational schema (`users`, `oauth_accounts`, `surveys`, `polls`, `options`, `vote_records`) with database-level XOR `CHECK` constraints and partial unique indexes.
- **Managed In-Memory Store:** Amazon ElastiCache for Redis (or containerized Redis during single-node bootstrap) handling atomic Lua vote-swapping (`HINCRBY`, `HSET`), two-tier rate limiting (per-identity Token Bucket + per-IP `ZSET` Sliding Window), and multi-worker Pub/Sub fanout (`channel:poll:*`).

### 2. Network Isolation & Security
- **VPC & Security Groups:**
  - Public ingress restricted strictly to ports `80` (HTTP), `443` (HTTPS), and `22` (SSH restricted to admin IP).
  - Database port `5432` (PostgreSQL) and cache port `6379` (Redis) are blocked from public internet access (`0.0.0.0/0`) and isolated via private VPC Security Group rules permitting inbound traffic exclusively from the EC2 application Security Group.
- **Reverse Proxy & TLS:** Caddy / Nginx reverse proxy terminating TLS/HTTPS automatically for `consensus.parikar.in` (via DNS `A` record), serving the compiled React + Vite static bundle and proxying `/api/*`, `/auth/*`, and long-lived `text/event-stream` SSE connections (with proxy buffering disabled and 15s keepalive heartbeats) to Uvicorn (`consensus.main:app`).
- **Multi-Provider OAuth/OIDC Callback Integration:** Production redirect URIs registered for Google OAuth, GitHub OAuth, and custom Shomei OIDC (`/auth/callback/{provider}`) using `Secure`, `HttpOnly`, `SameSite=Lax` session cookies.

### 3. Cost-Controlled Lifecycle & Automated Guardrails
- **Automated Scheduled Shutdown (FinOps Safety Net):** Amazon EventBridge Scheduler + AWS Lambda (`boto3`) cron rule configured to automatically stop idle EC2 and RDS instances during off-hours, paired with AWS Free Plan credit limits and budget alerts so the deployment stays strictly at **$0.00** cost.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Backend Framework** | Python 3.12+, FastAPI, Uvicorn (ASGI), Pydantic v2 (`pydantic-settings`) |
| **Relational Database** | PostgreSQL 16, SQLAlchemy 2.0 (Async), `asyncpg` |
| **In-Memory & Streaming** | Redis 7 (`redis[hiredis]`), Atomic Lua Scripts, Redis Pub/Sub, SSE (`text/event-stream`) |
| **Authentication** | `Authlib` (Google OIDC, GitHub OAuth2, Shomei OIDC), `itsdangerous`, `PyJWT`, `httpx` |
| **Frontend** | React 18, TypeScript, Vite 6, Tailwind CSS, React Router v6, `qrcode.react`, `lucide-react` |
| **Cloud & Infra** | AWS EC2, Amazon RDS (PostgreSQL), Amazon ElastiCache (Redis), Caddy/Nginx, EventBridge + Lambda |

---

## Project Structure

```text
consensus/
├── docker-compose.yml              # Local PostgreSQL 16 + Redis 7 services
├── backend/
│   ├── pyproject.toml              # uv / PEP 621 dependencies & pytest config
│   ├── src/consensus/
│   │   ├── main.py                 # FastAPI app, lifespan (flusher + SSE), /health
│   │   ├── core/                   # Config, asyncpg engine, Redis pool, security/hashing
│   │   ├── models/                 # SQLAlchemy models (User, OAuthAccount, Survey, Poll, Option, VoteRecord)
│   │   ├── schemas/                # Pydantic v2 request/response contracts
│   │   ├── services/               # Lua vote engine & two-tier Redis rate limiter
│   │   ├── sse/                    # SSEManager + Redis Pub/Sub fanout listener
│   │   ├── worker/                 # Write-behind BatchFlusher (Redis -> PostgreSQL)
│   │   └── api/                    # Auth, Polls, Surveys, SSE stream, User history
│   └── tests/
│       ├── test_vote_atomicity.py  # Concurrent vote, vote-swap, and batch-flush tests
│       └── load_test.py            # High-concurrency async burst benchmark
└── frontend/
    ├── package.json
    └── src/
        ├── api/                    # Fetch client, auth, polls, surveys, users APIs
        ├── hooks/                  # useAuth, usePollStream (rAF-batched EventSource)
        ├── components/             # Layout (PuzzleBackdrop), Poll RoomSharePass, Analytics charts
        └── pages/                  # Landing, CreatePoll, PollManage, PollView, Analytics, Profile, SurveyView
```

---

## Local Development Setup

### Prerequisites
- Docker & Docker Compose
- Python 3.12+ with [`uv`](https://docs.astral.sh/uv/)
- Node.js 20+ & `npm`

### 1. Start PostgreSQL 16 & Redis 7
```bash
docker compose up -d
```

### 2. Configure Environment Variables
Create a `.env` file in the repository root with your local database, Redis, session secret, and OAuth credentials:
```bash
DATABASE_URL=postgresql+asyncpg://postgres:postgres@localhost:5432/consensus
REDIS_URL=redis://localhost:6379/0
FINGERPRINT_SALT=your-32-char-salt
SECRET_KEY=your-32-char-session-secret
ENVIRONMENT=development
APP_BASE_URL=http://localhost:8000
FRONTEND_URL=http://localhost:5173
VITE_API_URL=http://localhost:8000
```

### 3. Run the Backend API
```bash
cd backend
uv sync
uv run uvicorn consensus.main:app --reload --host 0.0.0.0 --port 8000
```
- Health check: `GET http://localhost:8000/health`
- Interactive OpenAPI docs: `http://localhost:8000/docs`

### 4. Run the Frontend Dev Server
```bash
cd frontend
npm install
npm run dev
```
- Frontend runs at `http://localhost:5173` (with Vite proxy forwarding `/api`, `/auth`, and SSE streams to `:8000`).

---

## Testing & Verification

### Automated Atomicity & Persistence Tests
Requires PostgreSQL and Redis running (`docker compose up -d`):
```bash
cd backend
uv run pytest tests/test_vote_atomicity.py -v
```
Verifies concurrent vote atomicity, mutable vote-swapping without tally drift, and write-behind batch flushing to PostgreSQL.

### High-Concurrency Burst Benchmark
```bash
cd backend
uv run python tests/load_test.py
```

### Frontend Production Build Check
```bash
cd frontend
npm run build
```
