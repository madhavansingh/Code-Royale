# Code Royale: Security Model & Scaling Strategy

**Document Status:** Approved for Core Execution
**Audience:** DevSecOps, Platform Engineers, Backend Developers

---

## 1. Code Execution Security (MOST IMPORTANT)

Accepting arbitrary code strings from users over the internet and executing them on backend servers is inherently the most disastrous vulnerability surface of the entire platform.

**Docker Sandbox Isolation (gVisor):**
*   Standard Docker container isolation is insufficient against kernel privilege escalation exploits (e.g., Dirty COW). 
*   We utilize **gVisor** (by Google) as the runtime (`runsc`). gVisor intercepts kernel system calls, providing a distinct application kernel per Sandbox. If a user breaks out of the container user-space, they enter a secondary faux-kernel, isolated completely from the host OS.
*   *Network Limits:* The network namespace is completely disabled (`--network none`). No outbound HTTP/TCP requests exist. Users cannot download malicious payloads or DDoS internal VPC network layers.

**CPU/Memory Limits:**
*   Enforced aggressively at the Docker Container level using cgroups.
*   `--memory=256m`, `--memory-swap=256m` (No swapping allowed, aggressive OOMKills).
*   `--cpus="0.5"` (Limits to half a logical core). 
*   *PIDs Limit:* `--pids-limit 128` prevents Fork Bombs.

**Timeouts:**
*   Hard Wall-Clock limit forced outside the container by the orchestrator. If the container process runs longer than 5000ms, the orchestrator issues a `SIGKILL` abandoning the process instantly to prevent infinite loops (e.g., `while True: pass`) from exhausting cluster capacity.

**Preventing Malicious Code:**
*   Filesystem operations (`fs.open`, `File` structs) are allowed locally, but the entire volume acts as an ephemeral `tmpfs`. Re-mounted cleanly per run.
*   Code size is capped at 64KB per submission at the API Gateway level.

---

## 2. Authentication & Authorization

*   **JWT-Based Auth:** 
    *   Stateless authentication. Tokens are short-lived (expiry 15 minutes). 
    *   Refresh tokens are issued alongside JWTs, handled via HTTP-Only, `Secure`, `SameSite=Strict` cookies to entirely prevent cross-site request forgery (CSRF) and mitigate XSS leakage.
*   **Secure Login Flow:** 
    *   Passwords use `bcrypt` with a minimum cost factor of `12`.
    *   OAuth (GitHub/Google) is the preferred authentication path, eliminating internal credential storage risk.
*   **Session Handling:** 
    *   If an account requires a lockdown, the Redis cache holding valid `refresh_tokens` is wiped for that user ID, forcefully logging out all devices after the 15-minute JWT drops.

---

## 3. Anti-Cheat Mechanisms

*   **Detecting Multiple Accounts:**
    *   A single IP address cannot maintain more than one active WebSocket match session. (Edge case: Universities/Dorms IP sharing. Handled via browser fingerprinting heuristics supplementing IP data).
*   **Unusual Submission Speed:**
    *   The `matches` module tracks Time-to-Solve. If a user receives a Hard problem and submits a mathematically perfect, complex algorithm in 4 seconds, the system calculates a Suspicious Dev Threshold (SDT).
    *   If SDT aggregates > 3 instances, the account loses Ranked matchmaking privileges pending manual admin review.
*   **Repeated Patterns:**
    *   Copy-paste frequency tracking. The frontend monitors `Ctrl+V` and calculates the code delta. Excessive pasting (>50% of the final code logic dumped instantly) flags the submission.

---

## 4. Rate Limiting

*   **API Rate Limits:**
    *   All REST routes are protected by a generic API Gateway limit (e.g., 60 requests per minute per IP).
*   **Socket Event Limits:**
    *   Protected by a Redis Token-Bucket algorithm running inside the WS Router memory frame.
    *   `run_code`: Max 1 call per 3 seconds.
    *   `submit_code`: Max 1 call per 10 seconds.
    *   Violating rates returns an immediate WS `RATE_LIMIT_ERROR`. Repeated violations automatically close the socket.

---

## 5. Input Validation

*   **Sanitization:**
    *   The platform does not render HTML based on user input, vastly reducing XSS risk. Usernames are restricted to alphanumeric characters using regex `^[a-zA-Z0-9_]{3,24}$`.
*   **Preventing Injection Attacks:**
    *   All PostgreSQL queries MUST use parameterized queries (prepared statements). String concatenation is strictly prohibited in SQL execution paths. Let the PG driver handle escaping.

---

## 6. Realtime Security

*   **Validating Socket Events:**
    *   Users are identified strictly by the JWT payload bound to their WS session, NOT by arbitrary user IDs sent in the JSON payload. `payload.user_id` is ignored server-side.
*   **Preventing Fake Submissions:**
    *   A client cannot spoof an `execution_result` mimicking the Execution Engine. The Redis Pub/Sub channels from Backend->WS Server are heavily isolated from Client->WS Server TCP streams.

---

## 7. Data Protection

*   **Sensitive Data Handling:**
    *   Email addresses are PII. They are stored natively but must not be exposed on public `/profile` endpoints.
    *   If a user requests account deletion, the profile is hard-deleted from `users` (or PII is scrambled), but anonymized historical `submissions` are retained for algorithm training purposes.

---

## 8. Abuse Prevention

*   **Spam Matches:**
    *   If a user queues, joins a match, and instantly disconnects 3 times in a row, they trigger a "Deserter Penalty" locking them out of Matchmaking for 15 minutes.
*   **Intentional Disconnects vs Accidental:**
    *   Both are treated identically to prevent manipulation. Disconnecting while losing is a Loss.
*   **Griefing Behavior:**
    *   The system monitors "Hostage" holding. If a player solves the problem in 2 minutes, and the opponent types nothing for 13 minutes just to force the winner to wait out the clock, the AFK monitor drops the griefer after 90 seconds.

---

## 9. Logging & Monitoring

*   **Suspicious Activity Logs:**
    *   Application errors and security violations are pushed to an ELK Stack (Elasticsearch, Logstash, Kibana) or Datadog.
    *   Alert priorities: Container escapes > Match annulments > Server 500s > Client timeouts.
*   **Error Tracking:**
    *   Sentry is utilized on both Client and Server to capture uncaught exceptions, maintaining context on which WebSocket event caused a panic.

---

## 10. Scaling Strategy

### Horizontal Scaling
*   **Multiple Backend Servers:** The Node.js/Go API runs in Kubernetes behind a robust Load Balancer (Nginx/ALB). Because they are strictly stateless, auto-scaling relies simply on CPU/Memory triggers.
*   **Load Balancing:** Round-Robin distribution handles external REST traffic.

### Realtime Scaling
*   **Multiple Socket Servers:** WS Servers are memory heavy. They scale horizontally.
*   **Redis Pub/Sub Backplane:** Essential for stateful bridging. If User A connects to WS_Node_1, and User B connects to WS_Node_4, actions from User A publish to Redis, which broadcasts to WS_Node_4, sending the event seamlessly to User B.

### Execution Scaling
*   **Multiple Docker Workers:** Execution is CPU intensive. The Code Runner Workers do not serve web traffic. They merely listen to a Redis List (`BLPOP execution_queue`). 
*   Kubernetes (KEDA) watches the queue length. If there are 50 pending submissions, KEDA scales the Execution Node pool from 10 to 50 dynamically, ensuring wait times never exceed a few seconds.

### Database Scaling
*   **Read Replicas:** The global leaderboard queries hit a read-only PostgreSQL replica to prevent table locks from blocking active match insertions.
*   **Caching Strategies:** The top 100 leaderboard is heavily cached via Redis `ZREVRANGE` and rebuilt completely every 15 minutes instead of querying PostgreSQL on every page load. Profile pages use stale-while-revalidate ETags.
