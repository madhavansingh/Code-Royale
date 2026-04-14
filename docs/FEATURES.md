# Code Royale: Features Documentation

**Document Status:** Approved for implementation
**Audience:** Backend Engineers, System Architects, Full-stack Developers

---

## 1. Feature Classification

To maintain an agile delivery schedule and avoid scope creep, the platform's features are divided into three distinct phases. Development efforts must strictly adhere to the requirements of the active phase.

*   **Core (MVP):** Features absolutely essential for the primary 1v1 battle loop to function. If any of these are missing, the product is non-viable.
*   **Growth Features:** Features built immediately post-MVP to drive retention, user acquisition, and social engagement. 
*   **Advanced / God-Level Features:** Extremely complex systems requiring massive scaling and data infrastructure, deferred to later funding/revenue stages.

---

## 2. CORE FEATURES (MVP — VERY DETAILED)

### 🔥 1. Matchmaking System

**Description:** The matchmaking engine is responsible for grouping players of similar skill levels into real-time battles with minimal queue times.

*   **Queue Flow:**
    *   User presses "Play". 
    *   Client opens a WebSocket (WS) connection to the Matchmaking Service or emits a `join_queue` event.
    *   User receives a `queue_joined` ACK with an estimated wait time.
    *   Backend places the user in a Redis-backed queue/sorted set parameterized by their Elo score.
*   **Match Pairing Logic:**
    *   A worker process continuously polls the queue. 
    *   It looks for a pair of players where `abs(Player1.elo - Player2.elo) <= delta`.
    *   Initial `delta` is set to 50 Elo.
    *   *Expansion:* Every 5 seconds a user is in queue, their search `delta` increases by 10 points (max 200).
    *   Once a match is found, the players are popped from the queue.
*   **Timeouts:**
    *   If no match is found after 120 seconds, the user is removed from the queue and receives a `queue_timeout` event.
*   **Skill Matching Logic (Basic Rating):**
    *   All new players start at a baseline Elo of 1200.
    *   Players are segmented into brackets (e.g., Bronze: 0-1000, Silver: 1000-1400), but matchmaking only cares about raw Elo numbers.
*   **Edge Cases & Failure Handling:**
    *   *User leaves queue mid-search:* Client emits `leave_queue`. Backend must immediately remove their ID from the Redis pool to prevent ghost-matches.
    *   *No players available:* Rely on the 120-second timeout.
    *   *Multiple simultaneous joins:* Matchmaking worker must utilize Redis SETNX or similar locking to ensure a player is not placed in two concurrent matches. 
    *   *User disconnects while in queue:* WS disconnect triggers an automatic queue removal via a connection-loss hook.

### 🔥 2. Battle Session System

**Description:** Manages the state, real-time sync, and lifecycle of a specific 1v1 coding battle. 

*   **Session Creation:**
    *   Triggered immediately upon matchmaking success.
    *   Backend generates a unique `match_id` (UUID).
    *   Backend provisions a match state object in Redis (tracking start time, problem ID, player IDs, and states).
    *   Both clients receive a `match_found` event containing the `match_id` and problem metadata, and subscribe to a dedicated WS room (e.g., `room_${match_id}`).
*   **Match Lifecycle:**
    *   *Pre-start:* 5-second synchronized countdown. 
    *   *Active:* The timer begins (e.g., 15:00 minutes). Code editing and execution are unblocked.
    *   *End:* Triggered when a player securely passes all test cases OR the timer equals 0.
*   **Session Termination:**
    *   Upon end trigger, the backend locks the session (rejecting further code submissions).
    *   Backend finalizes the result, calculates Elo changes, writes the match record to Postgres/MongoDB, and destroys the active Redis session.
    *   Clients are routed to the Summary Screen.
*   **Reconnection Logic:**
    *   If a player's WebSocket drops, the match continues.
    *   Upon client reload, the frontend queries the `/api/active-match` endpoint. If an active `match_id` is returned, the client automatically re-joins the WS room.
    *   The backend replies with the current state (time remaining, opponent progress).
    *   *Critical:* The player's timer does NOT pause while disconnected. Time lost is time lost.

### 🔥 3. Code Editor System

**Description:** The client-side interface where the logic is written. 

*   **Monaco Editor Integration:**
    *   Embed Microsoft's Monaco Editor for native VS Code feel (syntax highlighting, intellisense).
*   **Language Selection:**
    *   MVP Supports: Go, Python, JavaScript/Node, C++, Java.
    *   User can switch languages mid-match, but doing so resets their local editor state (with a confirmation warning).
*   **Autosave / State Sync:**
    *   Client locally stores editor content in `localStorage` keyed by `match_id` every 2 seconds to survive accidental browser refreshes.
    *   *Note:* The backend does NOT need to sync character-by-character typographics for the MVP (saves bandwidth).
*   **Restrictions:**
    *   Right-click context menu is disabled.
    *   Standard copy/paste (Ctrl+C/V) is allowed internally within the editor, but pasting massive blocks from outside the browser will trigger an anti-cheat flag in Phase 2.

### 🔥 4. Code Execution System

**Description:** The secure backend compilation and evaluation engine.

*   **Run vs Submit Difference:**
    *   *Run:* Executes the user's code only against the 2-3 public test cases visible in the UI. No penalties for failing. Rate-limited to 1 request per 3 seconds.
    *   *Submit:* Executes against the full suite (e.g., 20) hidden test cases. Failing a hidden test case incurs a penalty (see Game Logic). Rate-limited heavily (e.g., 1 request per 10 seconds).
*   **Test Case Execution:**
    *   Must use isolated Docker containers or gVisor sandbox per execution.
    *   Payload sent to engine: `{ language, code, test_cases_array }`.
    *   Execution engine returns a streamed array of results `[{ case: 1, status: 'PASS', time: 12ms, memory: 4MB }, { case: 2, status: 'FAIL', stdout: '...' }]`.
*   **Time / Memory Limits:**
    *   Strict limits enforced at the container level (e.g., Max CPU time = 2.0s for Python, 0.5s for C++; Max Memory = 256MB).
    *   Exceeding time yields a `TLE` (Time Limit Exceeded) status.
*   **Handling Infinite Loops:**
    *   Containers must be killed unconditionally if execution exceeds the hard wall-clock timeout (e.g., 5 seconds real-time), preventing denial-of-service on the execution cluster.
*   **Multi-language Support:**
    *   Language identifiers must strictly map to specific compiler/interpreter versions (e.g., `python3.10`, `gcc11`).

### 🔥 5. Opponent Progress System (CRITICAL)

**Description:** The async event system that notifies a player of what their enemy is doing to induce adrenaline.

*   **What is Visible:**
    *   Connection status (Online/Offline).
    *   Number of total submissions attempted (e.g., "Opponent Submitted 2 times").
    *   Max test cases passed on a *Submission* (e.g., "Opponent passed 4/10 test cases").
    *   Note: Progress updates are ONLY triggered on a "Submit" action, not on a "Run" action. 
*   **What is Hidden:**
    *   The opponent's actual code.
    *   The language they are writing in (keeps the mystery).
    *   Their "Run" output.
*   **Update Frequency & Sync Mechanism:**
    *   When Player A hits "Submit", the execution engine streams results back to the session manager.
    *   Session manager updates the highest passing high-water mark in Redis.
    *   Session manager emits a WS event `opponent_progress: { passed: 4, total: 10 }` to Player B immediately.
    *   Player B sees an animated bar fill up to 40%.

### 🔥 6. Result System

**Description:** Calculates the winner and processes the aftermath.

*   **How Winner is Decided:**
    1.  First player to receive a `PASS` on all hidden test cases.
    2.  If time expires, it goes to Tie Breakers.
*   **Tie Cases (Time Expired):**
    *   *Step 1:* Most test cases passed wins.
    *   *Step 2:* If both passed 5/10 test cases, the player with the *fewest wrong submissions* wins.
    *   *Step 3:* If still tied, the match is a Draw.
*   **Scoring Logic:**
    *   On a full completion win, execution time and memory are recorded for bragging rights, but speed-to-submit dictates the win.
*   **Post-Match Summary:**
    *   Displays a side-by-side modal.
    *   Reveals opponent's final submitted code.
    *   Shows delta Elo change.

### 🔥 7. Rating System (BASIC)

**Description:** Mathematical skill ranking.

*   **Win/Loss Rating Change:**
    *   Uses a standard Elo formula with a K-factor of 32.
    *   A win against a strictly higher Elo opponent awards more points (+20 to +30).
    *   A win against a lower Elo opponent awards fewer points (+5 to +15).
    *   Draws calculate a minor Elo exchange trending towards the middle ground.
*   **Anti-Abuse Rules:**
    *   If a match resolves in < 15 seconds, flag for review (potential script bot) and suppress Elo calculations temporarily.
*   **Edge Cases:**
    *   *Disconnect / Rage Quit:* If a user closes the browser and does not return before the timer expires, they forfeit. They lose Elo; opponent gains Elo. 
    *   If the server drops the match entirely (internal 500 error), the match is annulled. No Elo changes.

---

## 3. GROWTH FEATURES

Expand upon completion of the MVP.

### 1. Leaderboards (Global, Regional, Friends)
*   **Data Required:** Aggregated materialized views of user Elo standings, refreshed every 15 minutes.
*   **APIs Needed:** `GET /leaderboard/global`, `GET /leaderboard/friends`.
*   **Edge Cases:** Handling identical Elo scores (sort by total wins as a secondary metric); handling unranked users (hide them until 10 placement matches are played).

### 2. Profiles (Stats, History)
*   **Data Required:** Lifetime wins, losses, win rate%, favorite language, recent match history array limit 50.
*   **APIs Needed:** `GET /users/{id}/profile`, `GET /users/{id}/matches`.
*   **Edge Cases:** Ensuring private matches (friendly challenges) aren't mathematically added to official Ranked global stats.

### 3. Friends System
*   **Data Required:** Bidirectional social graph (User A -> Follows -> User B).
*   **APIs Needed:** `POST /friends/request`, `POST /friends/accept`, `GET /friends/online`.
*   **Edge Cases:** Hitting a Max Friend limit (e.g., 500) to prevent payload bloat; handling blocking/muting.

### 4. Direct Challenge System
*   **Data Required:** WS event channel for `challenge_invite`.
*   **APIs Needed:** `POST /challenge/send`, `POST /challenge/accept`.
*   **Edge Cases:** Inviting a user who is currently in a match (return 409 Conflict); challenge expiry (auto-reject after 60 seconds).

---

## 4. ADVANCED FEATURES (DESIGN ONLY)

Highly ambitious roadmap items requiring architecture overhauls.

*   **Team Battles (2v2, 3v3):**
    *   *How it works:* Teams share an Elo rating. They share a single live Monaco editor view across multiple browsers (like Google Docs). Only the "Captain" can hit Submit.
    *   *Dependencies:* Operational Transform (OT) or CRDT algorithms for real-time multiplayer text editing.
    *   *Complexity:* Extremely High. Resolving race condition keystrokes is notoriously difficult.
*   **Spectator Mode:**
    *   *How it works:* A read-only WS connection allows hundreds of users to join a room and observe the text-diffs and test cases live.
    *   *Dependencies:* Pub/Sub architecture scaling (e.g., Redis Streams branching into horizontally scaled Node.js clusters).
    *   *Complexity:* High. Broadcaster/Subscriber fan-out issues.
*   **Replay System:**
    *   *How it works:* The backend records every keystroke delta with a precise timestamp. Users can click "Replay" post-match to watch the code construct itself.
    *   *Dependencies:* Highly optimized binary storage format to store keystrokes; specific player UI.
    *   *Complexity:* Medium-High. Storage costs will skyrocket.
*   **AI Coaching:**
    *   *How it works:* Feeds the losing user's code to an LLM alongside the optimal solution, asking for a pedagogical hint.
    *   *Dependencies:* OpenAI/Anthropic API integration.
    *   *Complexity:* Medium. Prompt engineering and latency are the main challenges.
*   **Tournament System:**
    *   *How it works:* 64-player automated brackets. Players must check-in; matches instantiate simultaneously. Winners automatically advance.
    *   *Dependencies:* Complex state machine for bracket progression.
    *   *Complexity:* High. Managing synchronous rounds preventing a single long match from delaying the entire bracket.
*   **Daily Missions & Streaks:**
    *   *How it works:* Dynamic trackers (e.g. "Win 3 games without returning an Out of Bounds Error").
    *   *Dependencies:* Event-sourcing pipeline monitoring execution outputs.
    *   *Complexity:* Medium. Requires flexible rule engine.
