# Code Royale: Real-Time Engine System

**Document Status:** Approved for Core Execution
**Audience:** Backend Engineers, System Architects, Real-Time Systems Specialists

---

## 1. WebSocket Architecture

Code Royale requires extremely fault-tolerant real-time duplex communication. 

*   **Connection Flow:**
    *   The Next.js client initiates a WebSocket connection to `wss://realtime.coderoyale.io/` immediately upon mounting the Dashboard or logging in.
    *   Connection Upgrade occurs (HTTP -> WS).
*   **Authentication (Token-Based):**
    *   The initial upgrade request MUST contain the JWT in the `Authorization` header, or immediately send an `auth:challenge` payload upon socket open.
    *   If no valid JWT is provided within 5 seconds of the socket opening, the server forcibly terminates the socket (`conn_close: Unauthorized`).
*   **Rooms (Match-Based Rooms):**
    *   Using the Pub/Sub Room architecture, clients listen merely to their personal channel `user:{user_id}` and dynamic rooms they join, such as `match:{match_id}`.
    *   Message broadcasting to `match:{match_id}` reaches exactly the 2 players inside it.

---

## 2. Event System (VERY DETAILED)

All communication over the WebSocket utilizes JSON. A strict event emitter/receiver structure exists.

### Core Events:

#### 1. `join_queue`
*   **Sender:** Client
*   **Receiver:** Server
*   **Payload Structure:** `null` (Identity derived from WS auth state)
*   **Example JSON:** `{ "event": "join_queue", "payload": {} }`

#### 2. `leave_queue`
*   **Sender:** Client
*   **Receiver:** Server
*   **Payload Structure:** `null`
*   **Example JSON:** `{ "event": "leave_queue", "payload": {} }`

#### 3. `match_found`
*   **Sender:** Server
*   **Receiver:** Client
*   **Payload Structure:** UUID `match_id`, Opponent details.
*   **Example JSON:** 
    ```json
    { 
      "event": "match_found", 
      "payload": {
        "match_id": "a1b2c3d4-...",
        "opponent": { "username": "sweatLord99", "elo": 1450 }
      } 
    }
    ```

#### 4. `match_start`
*   **Sender:** Server
*   **Receiver:** Client
*   **Payload Structure:** Problem metadata and start timestamp.
*   **Example JSON:** 
    ```json
    {
      "event": "match_start",
      "payload": {
        "problem_id": "9xk2-jsdk",
        "title": "Reverse Linked List",
        "time_limit_sec": 900,
        "starts_at_epoch": 167891234000
      }
    }
    ```

#### 5. `run_code` (Public Test Cases Only)
*   **Sender:** Client
*   **Receiver:** Server
*   **Payload Structure:** Code, Language.
*   **Example JSON:** 
    ```json
    {
      "event": "run_code",
      "payload": { "lang": "python3", "code": "def solve(): return 1" }
    }
    ```

#### 6. `submit_code` (Hidden Test Cases - Official)
*   **Sender:** Client
*   **Receiver:** Server
*   **Payload Structure:** Code, Language.
*   **Example JSON:** 
    ```json
    {
      "event": "submit_code",
      "payload": { "lang": "cpp", "code": "int main() { return 0; }" }
    }
    ```

#### 7. `execution_result`
*   **Sender:** Server
*   **Receiver:** Client (Only to the user who requested the execution)
*   **Payload Structure:** Result array, compilation errors, status.
*   **Example JSON:** 
    ```json
    {
      "event": "execution_result",
      "payload": {
        "status": "FAIL",
        "passed_cases": 3,
        "total_cases": 10,
        "runtime_ms": 120,
        "memory_mb": 4.5
      }
    }
    ```

#### 8. `opponent_progress`
*   **Sender:** Server
*   **Receiver:** Client (Sent to the opponent to induce panic)
*   **Payload Structure:** State of opponent relative to test cases.
*   **Example JSON:** 
    ```json
    {
      "event": "opponent_progress",
      "payload": { "status": "evaluating" }
    }
    // Followed a moment later by:
    {
      "event": "opponent_progress",
      "payload": { "status": "failed", "passed_cases": 3, "total_cases": 10 }
    }
    ```

#### 9. `match_end`
*   **Sender:** Server
*   **Receiver:** Client
*   **Payload Structure:** Winner details, Elo changes.
*   **Example JSON:** 
    ```json
    {
      "event": "match_end",
      "payload": {
        "winner_id": "user_777",
        "reason": "ALL_TESTS_PASSED",
        "elo_delta": 24,
        "opponent_code": "def solve(): ..."
      }
    }
    ```

---

## 3. Match Room System

*   **Each match = One room:** Upon `match_found`, players are automatically subscribed to `room:match_{match_id}`.
*   **How users join/leave:** The server enforces room logic based on Match state in Redis. A client cannot send a `join_room` request arbitrarily; they are placed in it server-side.
*   **Room Lifecycle:** Created upon Match Start. Destroyed exactly 60 seconds after `match_end` is broadcast, purging it from memory.

---

## 4. State Synchronization

*   **How code state is synced:** The MVP explicitly DOES NOT sync code keystrokes to the server. Real-time character syncing uses too much bandwidth for low utility.
*   **Update Triggers:** State synchronization exclusively happens during a `submit_code` action or when the server updates the `time_remaining`.
*   **Conflict Handling:** The server's Redis Cache holds the Master Copy of the match state (who passed what test cases). The client UI is merely a terminal rendering that state.

---

## 5. Latency Handling

*   **Debounce Strategies:** Any client button tied to WebSocket events (like clicking "Submit") is debounced client-side for 3 seconds, AND rate-limited server-side, preventing WS overflow.
*   **Minimizing Lag:** WebSockets bypass HTTP handshakes. However, if ping exceeds 250ms, the client UI will display a red "Poor Connection" icon. 
*   **Ensuring Fairness:** Action evaluations (like who submitted first) are based purely on the millisecond timestamp when the WebSocket frame *hits the server gateway router*, ensuring connection length does not heavily skew deterministic outcomes. The server sets a `server_received_at` timestamp.

---

## 6. Reconnection Logic (VERY IMPORTANT)

Connections on cellular networks will drop. The system must degrade gracefully.

*   **User disconnects mid-match:** Server WS process triggers an `onclose` hook. It tags the user's connection status in Redis as `DISCONNECTED`. The opponent receives `opponent_network: offline`.
*   **How long session persists:** The Match Session refuses to die until the Battle Timer reaches `0`. If a player is disconnected for 14 minutes, they can still reconnect for the final minute.
*   **How state is restored:** Upon Reconnect, the client emits `auth`. Then emits `sync_request: { match_id }`. The server reads the current Match state from Redis and immediately blasts a `sync_state` payload, aligning the client's local progress bars and timer. Local code is retrieved from `localStorage`.

---

## 7. Event Ordering & Race Conditions

*   **Simultaneous Submissions:** Both clients submit `submit_code` at 14:59:59.
*   **Handling Conflicts:** 
    *   Node/Go workers handling WS events must NEVER write match completion states aggressively without a lock.
    *   Worker applies Redis `SETNX match_lock_{id}`. 
    *   If Player A acquired lock, evaluated their code, and won, it sets `winner=PlayerA`. 
    *   Player B acquires the lock 50ms later. Before evaluating code, the worker notes `winner` is already populated. Player B's submission is ignored, returning "Match Concluded".
*   **Ensuring Deterministic Outcomes:** Database/Redis transactions must atomicize final Win conditions.

---

## 8. Security in Realtime

*   **Event Validation:** Every JSON payload goes through a Zod/Joi validator schema. Any extra fields or type mismatch results in the socket terminating violently, penalizing potential botters/hackers.
*   **Preventing Fake Events:** A user cannot emit `execution_result` mimicking the server. The WS Router strips or ignores any reserved event namespaces originating from the Client channel.
*   **Rate Limiting:** A `sliding-window` rate limit in Redis based on WebSocket connection ID. Max 10 messages per 10 seconds. Breaches trigger temporary blindings.

---

## 9. Performance Optimization

*   **Reducing Payload Size:** Avoid nested bloated JSON. Instead of sending the full testcase text on `run`, send only `{ id: 1, status: PASS }`.
*   **Batching Updates:** Server pushes server-ticks (like time boundaries or spectator view counts) in aggregated 2.0-second intervals rather than firing constantly.
*   **Efficient Broadcasting:** Use pure Redis Pub/Sub directly hooked locally to native node processes. 

---

## 10. Future Extensions

*   **Spectator Mode:** Introduces `SpectatorRooms`. These rooms receive rate-limited, batched updates to prevent 10,000 spectators from crashing a player's exact instance.
*   **Replay System:** The client will begin dumping `localStorage` diffs via a `sync_replay_diff` WS event every 5 seconds. The server appends these to an object storage bucket (S3).
*   **Team Battles (Multi-user rooms):** CRDT algorithms (like Yjs) will be introduced purely to sync the Monaco Editor instances between teammates inside the same WS room, requiring substantial frontend refactoring.
