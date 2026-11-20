import asyncio
import json
import logging
from typing import Optional, Tuple

from redis.asyncio import Redis

from consensus.core.config import settings

logger = logging.getLogger("consensus.sse.manager")


class SSEManager:
    """Manages active Server-Sent Events (SSE) client streams grouped by poll_id

    and fans out live broadcast events across multiple worker processes using Redis Pub/Sub.
    """

    def __init__(self):
        # Maps poll_id (str) -> set of asyncio.Queue instances (one per connected SSE client)
        self.active_rooms: dict[str, set[asyncio.Queue[Tuple[str, str]]]] = {}
        self._pubsub_redis: Optional[Redis] = None
        self._pubsub = None
        self._listener_task: Optional[asyncio.Task] = None
        self._running = False

    def subscribe(self, poll_id: str, max_queue_size: int = 100) -> asyncio.Queue[Tuple[str, str]]:
        """Registers a new SSE client queue for the given poll_id room."""
        queue: asyncio.Queue[Tuple[str, str]] = asyncio.Queue(maxsize=max_queue_size)
        if poll_id not in self.active_rooms:
            self.active_rooms[poll_id] = set()
        self.active_rooms[poll_id].add(queue)
        logger.debug(f"SSE client subscribed to poll '{poll_id}'. Total local subscribers: {len(self.active_rooms[poll_id])}")
        return queue

    def unsubscribe(self, poll_id: str, queue: asyncio.Queue[Tuple[str, str]]) -> None:
        """Removes an SSE client queue from the given poll_id room."""
        if poll_id in self.active_rooms:
            self.active_rooms[poll_id].discard(queue)
            if not self.active_rooms[poll_id]:
                del self.active_rooms[poll_id]
        logger.debug(f"SSE client unsubscribed from poll '{poll_id}'.")

    def broadcast_to_local_room(self, poll_id: str, event_type: str, data: str) -> None:
        """Dispatches an event to all local SSE client queues in the given room."""
        queues = self.active_rooms.get(poll_id)
        if not queues:
            return

        for q in list(queues):
            try:
                q.put_nowait((event_type, data))
            except asyncio.QueueFull:
                logger.warning(f"SSE client queue full for poll '{poll_id}', dropping frame to prevent memory leak.")

    async def _pubsub_listener(self) -> None:
        """Dedicated background task that listens to Redis Pub/Sub channel:poll:*

        and fans out messages to local SSE subscriber queues in real time.
        """
        self._pubsub_redis = Redis.from_url(
            settings.REDIS_URL,
            encoding="utf-8",
            decode_responses=True,
        )
        self._pubsub = self._pubsub_redis.pubsub()
        await self._pubsub.psubscribe("channel:poll:*")
        logger.info("SSE Redis Pub/Sub subscriber subscribed to 'channel:poll:*'")

        try:
            async for message in self._pubsub.listen():
                if not self._running:
                    break
                if message and message.get("type") == "pmessage":
                    channel = message.get("channel", "")
                    poll_id = channel.split(":")[-1]
                    raw_data = message.get("data")
                    if poll_id and raw_data:
                        try:
                            parsed = json.loads(raw_data)
                            event_type = parsed.get("type", "tally_update")
                        except Exception:
                            event_type = "tally_update"

                        self.broadcast_to_local_room(poll_id, event_type, raw_data)
        except asyncio.CancelledError:
            pass
        except Exception as e:
            if self._running:
                logger.error(f"Unexpected error in SSE Redis Pub/Sub listener: {e}", exc_info=True)
        finally:
            if self._pubsub:
                await self._pubsub.punsubscribe("channel:poll:*")
                await self._pubsub.aclose()
            if self._pubsub_redis:
                await self._pubsub_redis.aclose()
            logger.info("SSE Redis Pub/Sub listener shut down cleanly.")

    def start(self) -> None:
        """Starts the Redis Pub/Sub background listener task."""
        if self._listener_task is None or self._listener_task.done():
            self._running = True
            self._listener_task = asyncio.create_task(self._pubsub_listener())
            logger.info("SSE ConnectionManager Pub/Sub subscriber started.")

    async def stop(self) -> None:
        """Stops the Redis Pub/Sub listener cleanly."""
        logger.info("Stopping SSE ConnectionManager...")
        self._running = False
        if self._listener_task and not self._listener_task.done():
            self._listener_task.cancel()
            try:
                await self._listener_task
            except asyncio.CancelledError:
                pass
        self.active_rooms.clear()


# Global SSE manager singleton
sse_manager = SSEManager()
