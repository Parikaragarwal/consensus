import asyncio
import json
import logging
import uuid
from datetime import datetime, timezone
from typing import Any, Optional

from redis.asyncio import Redis
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from consensus.core.config import settings
from consensus.core.database import AsyncSessionLocal
from consensus.core.redis import redis_client

logger = logging.getLogger("consensus.worker.flusher")


class BatchFlusher:
    """Async background worker that periodically drains dirty in-memory Redis tallies

    and pending voter audit events, executing bulk updates to PostgreSQL 16
    within single ACID transactions.
    """

    def __init__(
        self,
        interval_seconds: Optional[int] = None,
        redis: Optional[Redis] = None,
    ):
        self.interval = interval_seconds or settings.BATCH_FLUSH_INTERVAL_SECONDS
        self.redis = redis or redis_client
        self._task: Optional[asyncio.Task] = None
        self._running = False

    async def flush_poll(
        self,
        poll_id_str: str,
        session: AsyncSession,
    ) -> bool:
        """Flushes in-memory tallies and pending audit records for a single poll."""
        poll_uuid = uuid.UUID(poll_id_str)

        # 1. Read in-memory tallies from Redis
        tally_key = f"poll:{poll_id_str}:tally"
        tally_map = await self.redis.hgetall(tally_key)

        # 2. Read pending audit records from Redis
        pending_key = f"poll:{poll_id_str}:pending_records"
        raw_pending = await self.redis.hgetall(pending_key)

        # 3. Bulk Update Option vote_count in PostgreSQL using UPDATE ... FROM (VALUES ...)
        if tally_map:
            value_clauses = []
            params: dict[str, Any] = {}
            for idx, (opt_id_str, count_str) in enumerate(tally_map.items()):
                opt_param = f"opt_{idx}"
                cnt_param = f"cnt_{idx}"
                value_clauses.append(f"(CAST(:{opt_param} AS uuid), CAST(:{cnt_param} AS integer))")
                params[opt_param] = uuid.UUID(opt_id_str)
                params[cnt_param] = int(count_str)

            values_sql = ", ".join(value_clauses)
            bulk_update_sql = text(f"""
                UPDATE options AS o
                SET vote_count = v.cnt
                FROM (VALUES {values_sql}) AS v(opt_id, cnt)
                WHERE o.id = v.opt_id;
            """)
            await session.execute(bulk_update_sql, params)

        # 4. Process Pending Vote Records (Audits & Profile History)
        if raw_pending:
            for voter_key, event_json in raw_pending.items():
                try:
                    event = json.loads(event_json)
                except Exception:
                    continue

                user_id_val = uuid.UUID(event["user_id"]) if event.get("user_id") else None
                voter_hash_val = event.get("voter_hash")
                old_options = event.get("old_options", [])
                new_options = event.get("new_options", [])
                is_swap = event.get("is_swap", False)

                # Parse created_at timestamp
                created_at_dt = datetime.now(timezone.utc)
                if event.get("timestamp"):
                    try:
                        created_at_dt = datetime.fromisoformat(event["timestamp"])
                    except Exception:
                        pass

                # If vote is a swap, remove old choice records
                if is_swap and old_options:
                    old_uuids = [uuid.UUID(opt) for opt in old_options]
                    if user_id_val:
                        delete_sql = text("""
                            DELETE FROM vote_records
                            WHERE poll_id = :poll_id
                              AND user_id = :user_id
                              AND option_id = ANY(:old_uuids);
                        """)
                        await session.execute(
                            delete_sql,
                            {"poll_id": poll_uuid, "user_id": user_id_val, "old_uuids": old_uuids},
                        )
                    elif voter_hash_val:
                        delete_sql = text("""
                            DELETE FROM vote_records
                            WHERE poll_id = :poll_id
                              AND voter_hash = :voter_hash
                              AND option_id = ANY(:old_uuids);
                        """)
                        await session.execute(
                            delete_sql,
                            {"poll_id": poll_uuid, "voter_hash": voter_hash_val, "old_uuids": old_uuids},
                        )

                # Insert new choice records with ON CONFLICT DO NOTHING
                for new_opt_str in new_options:
                    opt_uuid = uuid.UUID(new_opt_str)
                    record_id = uuid.uuid4()

                    if user_id_val:
                        upsert_sql = text("""
                            INSERT INTO vote_records (id, poll_id, option_id, user_id, created_at)
                            VALUES (:id, :poll_id, :option_id, :user_id, :created_at)
                            ON CONFLICT (poll_id, option_id, user_id) WHERE user_id IS NOT NULL
                            DO NOTHING;
                        """)
                        await session.execute(
                            upsert_sql,
                            {
                                "id": record_id,
                                "poll_id": poll_uuid,
                                "option_id": opt_uuid,
                                "user_id": user_id_val,
                                "created_at": created_at_dt,
                            },
                        )
                    elif voter_hash_val:
                        upsert_sql = text("""
                            INSERT INTO vote_records (id, poll_id, option_id, voter_hash, created_at)
                            VALUES (:id, :poll_id, :option_id, :voter_hash, :created_at)
                            ON CONFLICT (poll_id, option_id, voter_hash) WHERE voter_hash IS NOT NULL
                            DO NOTHING;
                        """)
                        await session.execute(
                            upsert_sql,
                            {
                                "id": record_id,
                                "poll_id": poll_uuid,
                                "option_id": opt_uuid,
                                "voter_hash": voter_hash_val,
                                "created_at": created_at_dt,
                            },
                        )

        # 5. Clean up pending records in Redis now that DB transaction will commit
        if raw_pending:
            await self.redis.hdel(pending_key, *raw_pending.keys())

        return True

    async def flush_once(self) -> int:
        """Drains polls:dirty and persists all modified polls in one pass."""
        # Atomically pop dirty poll IDs from Redis
        dirty_poll_ids = await self.redis.spop("polls:dirty", count=100)
        if not dirty_poll_ids:
            return 0

        flushed_count = 0
        async with AsyncSessionLocal() as session:
            async with session.begin():
                for poll_id_str in dirty_poll_ids:
                    try:
                        await self.flush_poll(poll_id_str, session)
                        flushed_count += 1
                    except Exception as e:
                        logger.error(
                            f"Failed to flush poll {poll_id_str} to PostgreSQL: {e}",
                            exc_info=True,
                        )
                        # Re-add to dirty set so it is retried in the next cycle
                        await self.redis.sadd("polls:dirty", poll_id_str)

        return flushed_count

    async def _run_loop(self) -> None:
        """Continuous background loop running every N seconds."""
        logger.info(f"Batch flusher background worker started (interval: {self.interval}s)")
        while self._running:
            try:
                flushed = await self.flush_once()
                if flushed > 0:
                    logger.info(f"Batch flusher persisted {flushed} poll(s) to PostgreSQL.")
            except Exception as e:
                logger.error(f"Error during batch flusher loop cycle: {e}", exc_info=True)

            try:
                await asyncio.sleep(self.interval)
            except asyncio.CancelledError:
                break

    def start(self) -> None:
        """Starts the background asyncio task."""
        if self._task is None or self._task.done():
            self._running = True
            self._task = asyncio.create_task(self._run_loop())

    async def stop(self) -> None:
        """Gracefully stops the worker and drains all remaining dirty polls."""
        logger.info("Stopping batch flusher worker...")
        self._running = False
        if self._task and not self._task.done():
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass

        # Perform final drain so zero pending in-memory votes are lost on shutdown
        try:
            flushed = await self.flush_once()
            if flushed > 0:
                logger.info(f"Final shutdown drain persisted {flushed} poll(s) to PostgreSQL.")
        except Exception as e:
            logger.error(f"Error during final batch flusher drain: {e}", exc_info=True)


# Global flusher instance
flusher = BatchFlusher()
