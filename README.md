# Consensus

**High-Concurrency, Real-Time Polling & Quorum Engine**

> **Live Production:** [https://consensus.parikar.in](https://consensus.parikar.in)  
> **Repository:** [`git@github.com:Parikaragarwal/consensus.git`](https://github.com/Parikaragarwal/consensus)

Consensus is a full-stack, event-driven polling and survey platform engineered in **100% native async Python (FastAPI)** and **React + TypeScript**. Its core architectural objective is eliminating **write amplification and PostgreSQL row-lock contention during sudden vote spikes** by decoupling sub-millisecond in-memory vote ingestion (Redis + atomic Lua) from durable relational persistence (PostgreSQL 16 via a Write-Behind Batch Flusher) and streaming live tallies at 60fps over Server-Sent Events (SSE).

---

## Table of Contents

- [1. Problem Statement & Core Architecture](#1-problem-statement--core-architecture)
- [2. Key Features](#2-key-features)
- [3. System Design & Engineering Deep-Dive (Interview Reference)](#3-system-design--engineering-deep-dive-interview-reference)
  - [3.1 Zero-DB-Lock Vote Engine (Atomic Redis Lua)](#31-zero-db-lock-vote-engine-atomic-redis-lua)
  - [3.2 Write-Behind Cache (`BatchFlusher`)](#32-write-behind-cache-batchflusher)
  - [3.3 Two-Tier Rate Limiting (Token Bucket + Sliding Window)](#33-two-tier-rate-limiting-token-bucket--sliding-window)
  - [3.4 Real-Time SSE Streaming & 60fps Client Batching](#34-real-time-sse-streaming--60fps-client-batching)
  - [3.5 Security, Identity & Privacy Guarantees](#35-security-identity--privacy-guarantees)
- [4. Database Schema (PostgreSQL 16)](#4-database-schema-postgresql-16)
- [5. Redis In-Memory Keyspace Design](#5-redis-in-memory-keyspace-design)
- [6. API Surface Reference](#6-api-surface-reference)
- [7. Production Deployment & Cloud Architecture (AWS)](#7-production-deployment--cloud-architecture-aws)
- [8. CI/CD Pipeline (GitHub Actions)](#8-cicd-pipeline-github-actions)
- [9. Tech Stack & Project Structure](#9-tech-stack--project-structure)
- [10. Local Development & Verification](#10-local-development--verification)

---

## 1. Problem Statement & Core Architecture

In a naive polling application, every `POST /vote` executes `UPDATE options SET vote_count = vote_count + 1` and `INSERT INTO vote_records` directly against PostgreSQL. Under a sudden burst of 500–1,000+ concurrent voters on the same poll, all transactions serialize on the same `options` row lock, causing connection-pool exhaustion, tail-latency spikes, and deadlocks during mutable vote swaps.

Consensus solves this with a **Write-Behind Cache + Pub/Sub Fanout** architecture:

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

---

## 2. Key Features

- **3-Bay Flight Deck Poll Builder (`/polls/new`) & Host Cockpit (`/polls/:id/manage`):**
  - **Left Wing (Governance Engine):** Illuminated tactile policy tiles for **Multi-Selection** (locked post-publish to preserve ledger integrity), **Voter Authentication** (OAuth-only vs. Guest Fingerprinting), **Public Audit Trail**, **Starts At / Expires At** time windows, an instant **Open / Close Voting** toggle, and a 2-step **Danger Zone** room deletion flow.
  - **Center Console (Ballot Assembly):** Title, markdown-ready voter briefing, and 2–50 reorderable choices.
  - **Right Wing (Live Voter Simulator & `<RoomSharePass />`):** Real-time interactive ballot preview plus a branded SVG QR code (`qrcode.react`), short room ID, one-click link copy, and fullscreen **Projector Mode**.
- **Magnetic Notch Ballot & Interlocking Mosaic Quorum Strip (`/polls/:id`):**
  - Top 6px proportional mosaic bar updating live via SSE, keyboard quick-vote (`1`–`9`), QR hotkey (`Q`), and zero-race **mutable voting** (voters can swap choices cleanly).
- **Real-Time Analytics & Voter Audit Trail (`/polls/:id/analytics`):**
  - Live total votes and unique voter counts (`poll:{id}:choices` + PostgreSQL fallback), proportional **Full Picture** bar, and searchable/paginated **Voter Audit Table** (visible when `show_voters=True` or to the creator).
- **Multi-Question Surveys (`/surveys/new`, `/surveys/:id`):**
  - Groups ordered polls under a parent survey container, routing every question through the same Redis atomic pipeline.
- **Multi-Provider OAuth2/OIDC + Compliance Pages:**
  - Native Python `Authlib` flows for **Google OIDC**, **GitHub OAuth2**, and **Shomei OIDC** (`auth.parikar.in`), plus dedicated `/privacy` and `/terms` compliance pages.

---

## 3. System Design & Engineering Deep-Dive (Interview Reference)

### 3.1 Zero-DB-Lock Vote Engine (Atomic Redis Lua)
- **Implementation:** `backend/src/consensus/services/vote_engine.py` (`LUA_VOTE_SCRIPT`)
- **Why Lua instead of `WATCH`/`MULTI`/`EXEC`?** Optimistic locking (`WATCH`) retries on contention under hot-key spikes. A Lua script executes **atomically inside single-threaded Redis**, guaranteeing zero race conditions in a single network round-trip.
- **Execution Steps Inside `LUA_VOTE_SCRIPT`:**
  1. Validates `new_options` is non-empty and respects `allow_multiple` (`"0"` vs `"1"`).
  2. Verifies every chosen `option_id` exists in `poll:{poll_id}:tally` via `HEXISTS`.
  3. Reads prior selection from `poll:{poll_id}:choices` (`HGET`) for `voter_key` (`user:<uuid>` or `fp:<sha256>`).
  4. **Idempotent Short-Circuit:** If `old_choices_json == new_options_json`, returns current tallies immediately as `no_op: true` without mutating counters or marking dirty.
  5. **Mutable Vote Swap:** If a prior selection exists and differs, atomically decrements old option(s) (`HINCRBY -1`), increments new option(s) (`HINCRBY +1`), updates `poll:{poll_id}:choices` (`HSET` + `EXPIRE` 30 days).
  6. **Persistence & Broadcast Staging:** Adds `poll_id` to `polls:dirty` (`SADD`), writes the audit event (`user_id`, `voter_hash`, `old_options`, `new_options`, `is_swap`, `timestamp`) to `poll:{poll_id}:pending_records`, and `PUBLISH`es a JSON tally snapshot to `channel:poll:{poll_id}`.

### 3.2 Write-Behind Cache (`BatchFlusher`)
- **Implementation:** `backend/src/consensus/worker/flusher.py`
- **Single-Writer Principle:** Only the background `BatchFlusher` writes `options.vote_count` and `vote_records` to PostgreSQL during normal voting, eliminating concurrent row-lock contention.
- **Batch Flush Cycle (every `BATCH_FLUSH_INTERVAL_SECONDS = 5s`):**
  1. Pops dirty poll IDs from `polls:dirty` (`SPOP`).
  2. Reads authoritative counts from `poll:{id}:tally` and pending events from `poll:{id}:pending_records`.
  3. Executes a single bulk SQL statement per poll:
     ```sql
     UPDATE options AS o
     SET vote_count = v.cnt
     FROM (VALUES (:opt_0, :cnt_0), ...) AS v(opt_id, cnt)
     WHERE o.id = v.opt_id;
     ```
  4. Processes swaps (`DELETE FROM vote_records ... WHERE option_id = ANY(:old_uuids)`) and inserts new audit rows with `ON CONFLICT DO NOTHING`.
  5. Commits in **one ACID transaction** and deletes processed keys from `poll:{id}:pending_records`.
- **Graceful Shutdown:** FastAPI's `lifespan` calls `await flusher.stop()`, which performs a final drain of `polls:dirty` before closing database and Redis pools.

### 3.3 Two-Tier Rate Limiting (Token Bucket + Sliding Window)
- **Implementation:** `backend/src/consensus/services/rate_limiter.py`
- **Why Two Tiers?**
  1. **Per-Identity Atomic Lua Token Bucket (`TokenBucketRateLimiter`):** Keyed by `user:{uuid}` or salted SHA-256 fingerprint (`rate_limit:{identity_key}`), with burst capacity `5` and refill rate `1.0 token/sec`. Keying by voter identity solves the **Campus / Office NAT problem** (users behind a shared Wi-Fi IP do not exhaust each other's quota).
  2. **Per-IP Sliding Window (`ZSET`):** Keyed by client IP (`X-Forwarded-For` aware) using `ZREMRANGEBYSCORE` -> `ZCARD` -> `ZADD` -> `EXPIRE` (`60` requests / `60s`) as a network-level flood guardrail.

### 3.4 Real-Time SSE Streaming & 60fps Client Batching
- **Implementation:** `backend/src/consensus/api/sse.py`, `backend/src/consensus/sse/manager.py`, `frontend/src/hooks/usePollStream.ts`
- **Why SSE over WebSockets?** Tally broadcasts are strictly unidirectional (server $\rightarrow$ client). Standard HTTP `text/event-stream` works natively with `EventSource`, auto-reconnects on transient drops, and avoids bidirectional WebSocket state overhead.
- **Multi-Worker Fanout & Backpressure:**
  - `SSEManager` runs a dedicated Redis Pub/Sub listener (`psubscribe("channel:poll:*")`), allowing multiple Uvicorn workers (`--workers 2`) to stay synchronized.
  - Each connected client gets a bounded `asyncio.Queue(maxsize=100)`. If a slow client's queue fills, frames are dropped (`QueueFull`) rather than leaking server memory.
  - Sends `: keepalive\n\n` comments every `15s` to prevent reverse-proxy/NAT idle timeouts.
- **60fps Frontend Rendering:** `usePollStream.ts` buffers incoming `tally_update` events and flushes only the latest snapshot inside `requestAnimationFrame`, preventing React re-render storms during vote bursts.

### 3.5 Security, Identity & Privacy Guarantees
- **Session Cookies:** Signed with `itsdangerous.URLSafeTimedSerializer` (`consensus_session`), configured with `HttpOnly`, `SameSite=Lax`, and `Secure=True` when `ENVIRONMENT=production`.
- **Anonymous Fingerprinting:** `SHA-256(IP + "|" + User-Agent + "|" + FINGERPRINT_SALT + "|" + poll_id)` — prevents cross-poll tracking and avoids storing raw IPs in PostgreSQL.
- **Authorization & Governance:** Creator-only endpoints (`PATCH /polls/{id}`, `PATCH /polls/{id}/status`, `DELETE /polls/{id}`) verify `poll.creator_id == current_user.id`. `allow_multiple` is immutable post-creation to preserve tally semantics.

---

## 4. Database Schema (PostgreSQL 16)

Defined via SQLAlchemy 2.0 async models in `backend/src/consensus/models/`:

| Table | Key Columns & Constraints | Purpose |
| :--- | :--- | :--- |
| **`users`** | `id` (UUID PK), `username`, `email` (UNIQUE, indexed), `created_at` | Authenticated user accounts |
| **`oauth_accounts`** | `id` (UUID PK), `user_id` (FK `users.id` CASCADE), `provider`, `provider_account_id`, `UNIQUE(provider, provider_account_id)` | Links Google, GitHub, and Shomei OIDC identities to a user |
| **`surveys`** | `id` (UUID PK), `creator_id` (FK `users.id` CASCADE), `title`, `description`, `created_at` | Optional parent container grouping ordered polls |
| **`polls`** | `id` (UUID PK), `creator_id` (FK CASCADE), `survey_id` (FK SET NULL), `position`, `title`, `description`, `auth_required`, `allow_multiple`, `show_voters`, `is_active`, `starts_at`, `expires_at`, `created_at` | Poll metadata, schedule windows, and governance flags |
| **`options`** | `id` (UUID PK), `poll_id` (FK `polls.id` CASCADE), `text`, `vote_count` (updated only by `BatchFlusher`) | Ballot choices and durable vote counts |
| **`vote_records`** | `id` (UUID PK), `poll_id` (FK CASCADE), `option_id` (FK CASCADE), `user_id` (FK CASCADE, nullable), `voter_hash` (VARCHAR(64), nullable), `created_at` | Durable audit trail & user voting history |

**Database-Level Invariants on `vote_records`:**
- **XOR Check Constraint:** Enforces mutual exclusivity between authenticated and guest votes:
  ```sql
  CHECK ((user_id IS NOT NULL AND voter_hash IS NULL) OR (user_id IS NULL AND voter_hash IS NOT NULL))
  ```
- **Partial Unique Indexes:** Prevents duplicate rows at the database layer:
  - `UNIQUE (poll_id, option_id, user_id) WHERE user_id IS NOT NULL`
  - `UNIQUE (poll_id, option_id, voter_hash) WHERE voter_hash IS NOT NULL`

---

## 5. Redis In-Memory Keyspace Design

| Key Pattern | Redis Type | TTL | Purpose |
| :--- | :--- | :--- | :--- |
| `poll:{poll_id}:tally` | `HASH` | Persistent (cleaned on delete) | `{option_id: count}` updated atomically via `HINCRBY` |
| `poll:{poll_id}:choices` | `HASH` | 30 days (`CHOICES_TTL_DAYS`) | `{voter_key: JSON_option_ids}` enabling atomic vote swaps & unique voter counts |
| `polls:dirty` | `SET` | Persistent | Set of modified `poll_id`s queued for the next `BatchFlusher` cycle |
| `poll:{poll_id}:pending_records` | `HASH` | Cleared on flush | `{voter_key: serialized_event}` staged for ACID `vote_records` upserts |
| `rate_limit:{identity_key}` | `HASH` | `ceil(cap/rate) + 60s` | Per-identity Lua Token Bucket (`tokens`, `last_updated`) |
| `ip_rate_limit:{ip}` | `ZSET` | `60s` | Per-IP sliding-window request timestamps |
| `channel:poll:{poll_id}` | `PUB/SUB` | Ephemeral | Real-time tally delta broadcast channel across Uvicorn workers |

---

## 6. API Surface Reference

- **Health:** `GET /ping`, `GET /health` (checks live PostgreSQL + Redis connectivity)
- **Auth (`/auth`):**
  - `GET /auth/login/{provider}` (`google`, `github`, `shomei`)
  - `GET /auth/callback/{provider}` (exchanges code, links/creates user, sets `consensus_session` cookie)
  - `GET /auth/me`, `POST /auth/logout`
  - `GET /auth/dev-login` (available only when `ENVIRONMENT=development`) & `POST /auth/admin-login`
- **Polls (`/api/v1/polls`):**
  - `POST /api/v1/polls` (create poll & warm Redis tally hash)
  - `GET /api/v1/polls/user/me` (list creator's hosted polls with live Redis tallies)
  - `GET /api/v1/polls/{poll_id}` (metadata, options, live Redis tallies)
  - `PATCH /api/v1/polls/{poll_id}` & `PATCH /api/v1/polls/{poll_id}/status` (creator updates & open/close)
  - `DELETE /api/v1/polls/{poll_id}` (delete poll & purge Redis keys)
  - `POST /api/v1/polls/{poll_id}/vote` (two-tier rate-limited atomic Lua vote/swap)
  - `GET /api/v1/polls/{poll_id}/analytics` (live tallies, `unique_voters`, percentage breakdown, voter audit)
  - `GET /api/v1/polls/{poll_id}/stream` (SSE `text/event-stream` with `event: init`, `event: tally_update`, and `: keepalive`)
- **Surveys (`/api/v1/surveys`):** `POST /api/v1/surveys`, `GET /api/v1/surveys/{survey_id}`
- **Users (`/api/v1/users`):** `GET /api/v1/users/me/history`

---

## 7. Production Deployment & Cloud Architecture (AWS)

**Target Production Domain:** [https://consensus.parikar.in](https://consensus.parikar.in)  
**Region:** `ap-southeast-2` (Sydney) · **VPC:** `vpc-0edf33ccaad7c7bc5`

### 7.1 Cloud Topology & Compute
- **Compute Host:** AWS EC2 (`t3.micro`, Ubuntu 24.04 LTS, `x86_64`, 15 GiB `gp3` EBS root volume) configured with a persistent 1 GiB `/swapfile` (`fstab`) to guarantee memory headroom during frontend builds and dependency resolution.
- **Managed Relational Database:** Amazon RDS for PostgreSQL 16 (`db.t4g.micro`) hosting the persistent schema (`users`, `oauth_accounts`, `surveys`, `polls`, `options`, `vote_records`).
- **Managed In-Memory Store:** Amazon ElastiCache for Valkey / Redis (`cache.t4g.micro`) handling atomic Lua vote-swapping (`HINCRBY`, `HSET`), two-tier rate limiting, and multi-worker Pub/Sub fanout (`channel:poll:*`).

### 7.2 Network Isolation, Systemd & Reverse Proxy
- **Security Groups (`sg-0f315aa94a6c35ce3`):**
  - Public ingress restricted to TCP `80` (HTTP), `443` (HTTPS), and `22` (SSH).
  - PostgreSQL (`5432`) and Redis (`6379`) are blocked from `0.0.0.0/0` and isolated in private VPC subnets allowing inbound traffic exclusively from `sg-0f315aa94a6c35ce3`.
- **Systemd Service (`/etc/systemd/system/consensus.service`):**
  - Runs as `ubuntu:ubuntu` in `/home/ubuntu/consensus/backend` loading `/home/ubuntu/consensus/backend/.env`:
    `uv run uvicorn consensus.main:app --host 127.0.0.1 --port 8000 --workers 2`
  - `sudo systemctl restart consensus` triggers FastAPI's lifespan shutdown hook to drain `BatchFlusher` from Redis into RDS before stopping workers.
- **Caddy Reverse Proxy (`/etc/caddy/Caddyfile`):**
  - Automatic Let's Encrypt TLS for `consensus.parikar.in`, serving `/home/ubuntu/consensus/frontend/dist` (`try_files {path} /index.html`) and proxying `/api/*`, `/auth/*`, `/ping`, `/health`, `/docs`, `/openapi.json` to `127.0.0.1:8000`.
  - Default filesystem ACLs (`setfacl -d -m u:caddy:rX`) on `/home/ubuntu/consensus/frontend` automatically grant Caddy read access to fresh `npm run build` outputs.
- **Multi-Provider OAuth/OIDC Callbacks:** Production redirect URIs registered for Google, GitHub, and Shomei (`/auth/callback/{provider}`) with `Secure`, `HttpOnly`, `SameSite=Lax` cookies.

### 7.3 Cost-Controlled Lifecycle (FinOps Guardrail)
- **Automated Scheduled Shutdown:** Amazon EventBridge Scheduler + AWS Lambda (`boto3`) cron rule stops idle EC2 and RDS instances during off-hours, paired with AWS Free Plan credit limits and budget alerts to keep deployment at **$0.00** cost.

---

## 8. CI/CD Pipeline (GitHub Actions)

- **CI (`.github/workflows/ci.yml`):** Triggers on `push` / `pull_request` to `main`.
  - **`backend` job:** Spins up ephemeral `postgres:16-alpine` and `redis:7-alpine` service containers on the GitHub runner, installs `uv`, runs `uv sync --frozen`, and executes `uv run pytest -v` (`tests/test_vote_atomicity.py`).
  - **`frontend` job:** Uses Node 22, runs `npm ci` and `npm run build` (`tsc -b && vite build`) with `VITE_APP_ENV=production` and `VITE_API_URL=https://consensus.parikar.in`.
- **CD (`.github/workflows/deploy.yml`):** Triggers on `workflow_run` after `CI` succeeds on `main` (or manually via `workflow_dispatch`).
  - Connects to EC2 via SSH (`EC2_HOST`, `EC2_USER`, `EC2_SSH_KEY`), pulls `main`, runs `uv sync --frozen`, executes passwordless `sudo systemctl restart consensus` (`/etc/sudoers.d/consensus-deploy`), builds `frontend/dist`, and verifies `curl -sf https://consensus.parikar.in/health`.

---

## 9. Tech Stack & Project Structure

| Layer | Technology |
| :--- | :--- |
| **Backend** | Python 3.12+, FastAPI, Uvicorn (ASGI), Pydantic v2, SQLAlchemy 2.0 (Async), `asyncpg` |
| **In-Memory & Streaming** | Redis 7 / Valkey (`redis[hiredis]`), Lua Scripting, Redis Pub/Sub, SSE (`text/event-stream`) |
| **Auth** | `Authlib` (Google, GitHub, Shomei OIDC), `itsdangerous`, `PyJWT`, `httpx` |
| **Frontend** | React 18, TypeScript, Vite 6, Tailwind CSS, React Router v6, `qrcode.react`, `lucide-react` |
| **Infra & CI/CD** | AWS EC2, Amazon RDS, Amazon ElastiCache, Caddy, Systemd, GitHub Actions, EventBridge + Lambda |

```text
consensus/
├── .github/workflows/              # ci.yml (Postgres+Redis pytest + Vite build) & deploy.yml (EC2 SSH CD)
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
│       ├── conftest.py             # Session DB table initialization for clean CI/local test runs
│       ├── test_vote_atomicity.py  # Concurrent vote, vote-swap, and batch-flush tests
│       └── load_test.py            # High-concurrency async burst benchmark
└── frontend/
    ├── package.json
    └── src/
        ├── api/                    # Fetch client, auth, polls, surveys, users APIs
        ├── hooks/                  # useAuth, usePollStream (rAF-batched EventSource)
        ├── components/             # Layout (PuzzleBackdrop), RoomSharePass, Analytics charts
        └── pages/                  # Landing, CreatePoll, PollManage, PollView, Analytics, Profile, SurveyView, PrivacyPolicy, TermsOfService
```

---

## 10. Local Development & Verification

### 1. Start PostgreSQL 16 & Redis 7
```bash
docker compose up -d
```

### 2. Configure Environment Variables
Create a `.env` file in the repository root (all `.env*` files are gitignored):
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

### 3. Run Backend & Frontend
```bash
# Terminal 1 — Backend
cd backend && uv sync && uv run uvicorn consensus.main:app --reload --host 0.0.0.0 --port 8000

# Terminal 2 — Frontend
cd frontend && npm install && npm run dev
```

### 4. Run Tests & Production Build Check
```bash
cd backend && uv run pytest -v
cd frontend && npm run build
```
