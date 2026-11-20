import json
import uuid
from datetime import datetime, timezone
from typing import Any, Optional

from redis.asyncio import Redis
from redis.exceptions import ResponseError

from consensus.core.config import settings

LUA_VOTE_SCRIPT = """
-- KEYS:
-- 1: poll:{poll_id}:tally (Hash of option_id -> count)
-- 2: poll:{poll_id}:choices (Hash of voter_key -> JSON array of option_ids)
-- 3: polls:dirty (Set of modified poll_ids)
-- 4: poll:{poll_id}:pending_records (Hash of voter_key -> serialized audit event)
-- 5: channel:poll:{poll_id} (Pub/Sub channel for live broadcasts)

-- ARGV:
-- 1: poll_id (string)
-- 2: voter_key (string: "user:<uuid>" or "fp:<sha256>")
-- 3: new_option_ids_json (JSON string: '["opt1", "opt2"]')
-- 4: allow_multiple (string: "0" or "1")
-- 5: current_timestamp (string: ISO 8601 UTC)
-- 6: user_id (string or "")
-- 7: voter_hash (string or "")
-- 8: choices_ttl (number of seconds)

local tally_key = KEYS[1]
local choices_key = KEYS[2]
local dirty_key = KEYS[3]
local pending_key = KEYS[4]
local channel_key = KEYS[5]

local poll_id = ARGV[1]
local voter_key = ARGV[2]
local new_options_json = ARGV[3]
local allow_multiple = ARGV[4]
local timestamp = ARGV[5]
local user_id = ARGV[6]
local voter_hash = ARGV[7]
local choices_ttl = tonumber(ARGV[8])

local new_options = cjson.decode(new_options_json)
if #new_options == 0 then
    return redis.error_reply("ERR_EMPTY_OPTIONS")
end

if allow_multiple == "0" and #new_options > 1 then
    return redis.error_reply("ERR_MULTIPLE_NOT_ALLOWED")
end

-- 1. Validate that all selected options exist in the tally hash
for _, opt_id in ipairs(new_options) do
    local exists = redis.call("HEXISTS", tally_key, opt_id)
    if exists == 0 then
        return redis.error_reply("ERR_INVALID_OPTION:" .. opt_id)
    end
end

-- 2. Inspect previous choices for atomic swap
local old_choices_json = redis.call("HGET", choices_key, voter_key)
local is_swap = 0
local old_options = {}

if old_choices_json then
    old_options = cjson.decode(old_choices_json)
    
    -- Idempotent vote: if chosen options match previous exactly, return current state
    if old_choices_json == new_options_json then
        local raw_tallies = redis.call("HGETALL", tally_key)
        local tallies_map = {}
        local total = 0
        for i = 1, #raw_tallies, 2 do
            local k = raw_tallies[i]
            local v = tonumber(raw_tallies[i + 1])
            tallies_map[k] = v
            total = total + v
        end
        return cjson.encode({
            status = "OK",
            is_swap = false,
            tallies = tallies_map,
            total_votes = total,
            no_op = true
        })
    end

    -- User is changing/swapping their vote: atomically decrement old choices
    is_swap = 1
    for _, old_opt in ipairs(old_options) do
        redis.call("HINCRBY", tally_key, old_opt, -1)
    end
end

-- 3. Atomically increment newly chosen options
for _, new_opt in ipairs(new_options) do
    redis.call("HINCRBY", tally_key, new_opt, 1)
end

-- 4. Store current choices for the voter and refresh TTL
redis.call("HSET", choices_key, voter_key, new_options_json)
if choices_ttl and choices_ttl > 0 then
    redis.call("EXPIRE", choices_key, choices_ttl)
end

-- 5. Mark poll as dirty for the background batch flusher worker
redis.call("SADD", dirty_key, poll_id)

-- 6. Enqueue pending audit event for durable PostgreSQL persistence in Chunk 5
local audit_event = cjson.encode({
    poll_id = poll_id,
    user_id = (user_id ~= "" and user_id or nil),
    voter_hash = (voter_hash ~= "" and voter_hash or nil),
    old_options = old_options,
    new_options = new_options,
    is_swap = (is_swap == 1),
    timestamp = timestamp
})
redis.call("HSET", pending_key, voter_key, audit_event)

-- 7. Read updated tallies and compute total votes across all options
local raw_tallies = redis.call("HGETALL", tally_key)
local tallies_map = {}
local total_votes = 0
for i = 1, #raw_tallies, 2 do
    local k = raw_tallies[i]
    local v = tonumber(raw_tallies[i + 1])
    tallies_map[k] = v
    total_votes = total_votes + v
end

-- 8. Broadcast live update via Redis Pub/Sub for WebSocket subscribers
local pub_payload = cjson.encode({
    poll_id = poll_id,
    tallies = tallies_map,
    total_votes = total_votes,
    timestamp = timestamp
})
redis.call("PUBLISH", channel_key, pub_payload)

return cjson.encode({
    status = "OK",
    is_swap = (is_swap == 1),
    tallies = tallies_map,
    total_votes = total_votes,
    no_op = false
})
"""


class VoteEngine:
    """Zero-DB-lock fast ingestion vote engine executing atomic Redis Lua operations."""

    def __init__(self, redis: Redis):
        self.redis = redis
        self._vote_script = self.redis.register_script(LUA_VOTE_SCRIPT)

    async def cast_vote(
        self,
        poll_id: uuid.UUID,
        voter_key: str,
        option_ids: list[uuid.UUID],
        allow_multiple: bool,
        user_id: Optional[uuid.UUID] = None,
        voter_hash: Optional[str] = None,
    ) -> dict[str, Any]:
        """Atomically casts or swaps a vote in Redis."""
        keys = [
            f"poll:{poll_id}:tally",
            f"poll:{poll_id}:choices",
            "polls:dirty",
            f"poll:{poll_id}:pending_records",
            f"channel:poll:{poll_id}",
        ]

        now_iso = datetime.now(timezone.utc).isoformat()
        choices_ttl_seconds = settings.CHOICES_TTL_DAYS * 86400
        options_json = json.dumps([str(opt) for opt in option_ids])

        args = [
            str(poll_id),
            voter_key,
            options_json,
            "1" if allow_multiple else "0",
            now_iso,
            str(user_id) if user_id else "",
            str(voter_hash) if voter_hash else "",
            str(choices_ttl_seconds),
        ]

        try:
            raw_result = await self._vote_script(keys=keys, args=args)
            return json.loads(raw_result)
        except ResponseError as e:
            err_msg = str(e)
            if "ERR_INVALID_OPTION" in err_msg:
                invalid_opt = err_msg.split(":")[-1]
                raise ValueError(f"Option '{invalid_opt}' does not belong to poll '{poll_id}'.")
            if "ERR_MULTIPLE_NOT_ALLOWED" in err_msg:
                raise ValueError("Multiple options are not allowed on this single-choice poll.")
            if "ERR_EMPTY_OPTIONS" in err_msg:
                raise ValueError("At least one option must be selected.")
            raise
