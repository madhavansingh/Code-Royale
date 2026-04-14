# Code Royale: System Architecture

**Document Version:** 1.0  
**Target Audience:** System Architects, Backend Engineers, DevOps

---

## 1. High-Level System Overview

Code Royale is built on a distributed, microservices-oriented architecture designed to handle high-frequency WebSocket messaging, secure arbitrary code execution, and persistent relational state.

### System Diagram (Text Representation)

```text
[ Client (Next.js/React) ]
       |         |
     (REST)    (WebSocket)
       |         |
       v         v
[ API Server ] [ Realtime Server ]
       |         |
       +---------+
            |
            v
     [ Redis Cache ]
       (Pub/Sub & Queues)
            |
            v
 [ Code Execution Engine ]
 (Docker Sandbox Cluster)
            |
            v
 [ PostgreSQL Database ]
```

*   **Client (Frontend):** Next.js SSR/CSR hybrid managing the Monaco editor, matchmaking screens, and WebRTC/WebSocket client management.
*   **Backend API (Node.js/Go):** Stateless REST API handling authentication, CRUD for user data, matchmaking logic, and match record finalizations.
*   **Realtime Server (Node.js/Go):** Horizontally scalable, stateful WebSocket servers using Redis Pub/Sub backplanes for room messaging.
*   **Code Execution Engine (MicroVM/Docker):** Isolated sandbox environment to compile and execute untrusted user code safely with strict cgroups limits.
*   **Database (PostgreSQL):** Persistent source of truth for users, histories, Elo ratings, and match outcomes.
*   **Cache Layer (Redis):** In-memory datastore acting as the high-speed backbone for the matchmaking queue, active match states, and cross-server WebSocket message routing.

---

## 2. System Components Breakdown

### Frontend (Next.js)

*   **Pages:**
    *   `/dashboard`: Lobby hub, displaying global Elo standing, friend status, match history, and the primary "Play" queue trigger.
    *   `/battle/[match_id]`: The core arena. Contains the Monaco Editor instance, the problem description frame, the live opponent progress bar, and the timer.
    *   `/profile/[username]`: Public-facing view of achievements, win-rate, and historical replay links.
*   **State Management:**
    *   `Zustand` or `Redux Toolkit` to handle complex battle states (Countdown -> Active -> Evaluating -> Result) minimizing component re-renders.
    *   `localStorage` syncs Monaco model states every 2000ms.
*   **API / WS Integration:**
    *   `Axios` / `Fetch` with JWT Bearer tokens for all standard interactions.
    *   `Socket.io-client` or raw browser `WebSocket` API managed via a custom singleton hook to survive React Strict Mode re-renders without dropping connections.

### Backend (API Server)

*   **Responsibilities:**
    *   *Authentication:* JWT token generation (via OAuth/Auth0 or custom login).
    *   *Matchmaking Logic:* A CRON-like worker pulls from Redis matching arrays (`ZSCORE`) to pair players.
    *   *Match Records:* Inserting the final results (JSON match log, winners, time complexity) into Postgres after completion.
*   **REST Architecture:**
    *   Stateless design. Any instance of the API server should be able to handle any request. JWT validation occurs at the API Gateway or middleware layer.
*   **Request/Response Flow:**
    *   JSON over HTTPS. Strict schema validation using Zod or Joi to prevent malformed payload injections.

### Realtime Server (CRITICAL)

*   **WebSocket Server Responsibilities:**
    *   Keep alive and heartbeat (Ping/Pong every 15s) to guarantee accurate player presence.
    *   Routing events to specific battle 'Rooms'.
*   **Event-Driven Architecture:**
    *   No blocking operations on the WS thread. Every incoming payload is validated, handled (often emitting a job to Redis or broadcasting a message), and immediately returns execution.
*   **Connection Lifecycle:**
    *   `Connect -> Auth Challenge -> Subscribe Rooms -> Active Message Loop -> Disconnect Hook -> Redis Cleanup`.

### Code Execution Service

*   **Isolation Model (Docker Sandbox / gVisor):**
    *   The execution service sits completely detached from the API/Realtime infrastructure. 
    *   It uses temporary Docker containers or gVisor (a unified kernel sandbox) per payload.
    *   Network is strictly `none` preventing SSRF or botnet abuse.
    *   `pids_limit`, `memory`, and `cpu_quota` flags are strictly enforced via Docker daemon.
*   **Language Runners:**
    *   Bash scripts inside the containers wrapping compiler outputs. e.g., `timeout 2s python3 main.py < input.txt > output.txt`.
*   **Request/Response Workflow:**
    *   Listens to a RabbitMQ or Redis queue (e.g. `execution_jobs`). 
    *   Pulls job -> Provisions Sandbox -> Executes -> Pushes result out -> Destroys Sandbox.

### Database (PostgreSQL)

*   **Persistent Data:**
    *   Tables: `Users`, `Matches`, `MatchPlayers` (assoc table), `Problems`, `TestCases`.
*   **Indexing Strategy:**
    *   B-Tree Index on `elo_rating` for quick leaderboard aggregation.
    *   Hash index on `match_id` for fast replay lookups.
    *   Constraints: Unique identifiers for usernames, email.
*   **Relationships:**
    *   A Match `hasMany` MatchPlayers. A Problem `hasMany` TestCases.

### Cache (Redis)

*   **Matchmaking Queue:**
    *   Uses Sorted Sets (`ZADD matchmaking_pool <elo> <user_id>`). 
*   **Active Matches:**
    *   Hash map tracking real-time status: `HSET match:<id> status "ACTIVE" p1_passed 3 p2_passed 1 timeout 17290000`.
*   **Cross-Node Pub/Sub:**
    *   Because users in a match might connect to two different Realtime Server nodes, `Node A` must publish to Redis so `Node B` receives the message to route to Player 2.

---

## 3. Data Flow (VERY IMPORTANT)

### Matchmaking Flow

1.  **User Queueing:** User sends `POST /api/match/queue`. API Server writes user to Redis Sorted Set `match_pool_v1`.
2.  **Worker Evaluation:** A standalone Node.js cron worker polls `match_pool_v1` every 1000ms. 
3.  **Match Found:** Worker finds User A (1200 Elo) and User B (1190 Elo).
4.  **Session Created:** Worker generates a `match_id`. Worker writes `{match_id}` to both User A and User B's active-status keys in Redis.
5.  **Notification:** Worker publishes to Redis Pub/Sub topic `user:<id>`. The Realtime Server holding User A's connection receives this and emits `match_found` to the WS client. User B receives the same. Both connect to room `match_id`.

### Battle Flow

1.  **Code State Update:** User A types code. This is NOT sent per character. 
2.  **Progress Action:** User A clicks "Submit". 
3.  **Event Emit:** Client emits WS event `submit_code`.
4.  **Opponent Notification:** Realtime Server validates, accepts, and immediately publishes `opponent_status: "Evaluating"` to Room `match_id`. User B sees the spinner.

### Code Execution Flow

1.  **Trigger:** Following the step above, the Realtime Server pushes the `{code, lang, test_cases}` payload to the `judging_queue` in Redis.
2.  **Execution:** The Execution Service Worker pops the job. Creates Sandbox. Runs tests.
3.  **Result Aggregation:** Worker aggregates the stdout/stderr into a JSON object `[{test: 1, pass: true}]`. 
4.  **Callback:** Worker pushes result to Redis topic `judging_result:<match_id>`.
5.  **Broadcast:** Realtime Server intercepts the result, updates the official match object in Redis, checks if Win Condition met, and broadcasts `execution_result` to User A and `opponent_progress` to User B.

---

## 4. API Design

### Base URL: `/api/v1/`

**Matchmaking**
*   **POST** `/match/queue`
    *   *Req:* `Header: Bearer {token}`
    *   *Res:* `{ "status": "queued", "estimated_wait_ms": 4500 }`
*   **DELETE** `/match/queue`
    *   *Req:* `Header: Bearer {token}`
    *   *Res:* `200 OK`

**Match Data**
*   **GET** `/match/{match_id}`
    *   *Req:* none
    *   *Res:* `{ "match_id": "uuid", "problem": { "title": "Two Sum", "description": "..." }, "state": "ACTIVE" }`
*   **GET** `/match/{match_id}/results`
    *   *Req:* None (post-match)
    *   *Res:* arrays of code submissions, time complexity metrics.

**User Interaction**
*   **GET** `/users/{username}/stats`
    *   *Res:* `{ "elo": 1450, "wins": 34, "losses": 12 }`

---

## 5. Scalability Considerations

*   **Horizontal Scaling of Servers:**
    *   API servers are purely stateless (can be scaled via K8s HPA based on CPU).
    *   Realtime Servers are semi-stateful, demanding sticky sessions at the load balancer or fully embracing a Redis Backplane (e.g. Socket.io-redis-adapter) to ensure message propagation regardless of which host holds the TCP connection.
*   **Handling Multiple Matches:**
    *   The single greatest bottleneck is the Code Execution Docker cluster. Under load, 500 matches = 1000 users = potential 1000 containers spinning up simultaneously.
    *   *Solution:* Use a hot-pool of pre-warmed idle containers. When a job arrives, it uses a pre-warmed container and destroys it after, asynchronously replacing the pre-warmed pool.
*   **Stateless vs Stateful Components:**
    *   Match State in Redis prevents total disaster. If a Realtime Server dies, the Match lives in Redis. Client reconnects to a *new* Realtime Server, which fetches the Match State from Redis perfectly.

---

## 6. Failure Handling

*   **Server Crash During Match:**
    *   If a specific WS process node drops, Kubernetes kills the pod. Clients face a WS `onclose` event. Client logic implements an automatic exponential backoff reconnect. Client connects to a live node, sends `restore_session`, and the match continues unaffected.
*   **Execution Service Timeout:**
    *   If a container freezes, the orchestrator kills the container after a 10s hard-limit. It returns an internal `EXEC_ERROR`. The Realtime Server catches this and informs the user: "Execution Error: Service Timeout. You were not penalized." The user can submit again.
*   **Database Down:**
    *   If PostgreSQL drops, matches cannot be finalized. The match completes in Redis, attempts to flush to POSTGRES, fails, and dumps the payload into a Redis Dead Letter Queue (DLQ) to be re-attempted when Postgres recovers, preserving user Elo.

---

## 7. Deployment Strategy

*   **Dev Setup:** `docker-compose.yaml` orchestrating Node.js API, Node.js WS server, Redis, Postgres, and a local Python Docker daemon for testing sandboxing locally.
*   **Production Setup (Kubernetes):**
    *   `ingress-nginx` routing `/api` traffic to API pods, and `/socket` traffic to WS pods.
    *   PostgreSQL and Redis strictly managed via managed cloud services (e.g., AWS RDS, Amazon ElastiCache) for Multi-AZ redundancy.
*   **Containerization:**
    *   Execution containers use extremely minimal Alpine Linux images (e.g., `< 50MB`). 
    *   Code repos for Frontend, API, and Execution exist in a monorepo structure utilizing TurboRepo.
*   **Environment Separation:** strict separation between Pre-Production (Staging) vs Production to test Sandbox escapes and load handling without risking user Elo integrity.
