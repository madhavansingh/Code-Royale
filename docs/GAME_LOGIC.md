# Code Royale: Game Logic & Systems Design

**Document Status:** Approved for Core Execution
**Audience:** Backend Engineers, System Architects, Game Designers

---

## 1. Match Flow (VERY DETAILED)

The absolute chronological timeline of a game session. Backend services must strictly enforce State Transitions.

*   **STATE_QUEUE_JOIN:**
    *   *Action:* User payload added to memory broker (Redis).
    *   *Timing:* Start T=0.
    *   *UI Signal:* "Searching for opponent..." pulsing radar animation.
*   **STATE_MATCH_FOUND:**
    *   *Action:* Backend pairs players, locks them from joining other queues, provisions a `match_id` environment.
    *   *Timing:* Evaluated every 1000ms.
    *   *UI Signal:* Violent visual flash (e.g. screen shake, "MATCH FOUND!" text). UI locks out navigation away from the page.
*   **STATE_READY_CHECK (Optional but recommended):**
    *   *Action:* Both users must acknowledge the match via WS payload.
    *   *Timing:* 10-second timeout.
    *   *Transition:* If one client fails to ACK, the match aborts, and the faithful client is bumped to the front of the Matchmaking queue.
*   **STATE_COUNTDOWN:**
    *   *Action:* Connection is firmly established. Problem is pre-fetched but masked on the UI.
    *   *Timing:* Exactly 5.0 seconds. 
    *   *UI Signal:* 5..4..3..2..1 cinematic countdown.
*   **STATE_BATTLE_ACTIVE:**
    *   *Action:* Problem text is unmasked simultaneously for both players. Server internal timer begins dropping.
    *   *Timing:* Duration based on difficulty (e.g., Easy = 900 seconds, Med = 1800 seconds).
    *   *UI Signal:* Timer ticks down. IDE unlocks. 
*   **STATE_EVALUATING (Transient):**
    *   *Action:* Triggered when a player presses "Submit". Backend execution engine takes over.
    *   *Timing:* Variable, highly dependent on code efficiency and container spin-up (Goal: < 2.5 seconds).
    *   *UI Signal:* Spinner overlays IDE. "Evaluating Hidden Cases..."
*   **STATE_FINISHED:**
    *   *Action:* A formal winner is crowned. Session accepts zero new WebSocket code executions. Result rows written to DB.
    *   *Timing:* Lasts indefinitely on screen until user navigates away.
    *   *UI Signal:* Massive Victory/Defeat screen overlaid.

---

## 2. Win Conditions

To ensure absolute determinism, the server evaluates all states sequentially.

*   **Condition A: First Correct Submission (The Knockout)**
    *   If Player 1 submits code that returns `status: PASS` across all 100% of hidden test cases, Player 1 is immediately declared the winner. Match terminates instantly for Player 2, even if they are in the middle of typing.
*   **Condition B: Partial Correctness (Time-Based Tie Breaker)**
    *   If the global match timer hits `00:00:00`, the server tallies the highest hidden test case completion count generated from previous submissions.
    *   (e.g., Player 1 max passed: 7/10. Player 2 max passed: 5/10 -> Player 1 Wins).
*   **Condition C: Tie Breaker - Equal Cases Passed**
    *   If both passed 5/10 cases when time runs out, the winner is determined by the *fewest wrong submissions*.
    *   If wrong submissions are also tied, the winner is determined by *Time Complexity/Runtime* on the passed test cases. (e.g., Player 1's code ran in 40ms, Player 2's ran in 120ms -> Player 1 Wins).
*   **Condition D: Total Failure (No Correct Submissions)**
    *   If time expires and both players have 0 test cases passed on all submissions, the match is a DRAW. No Elo is lost or gained.

---

## 3. Submission Rules

Submitting to the remote compiler/judge requires heavy server restrictions to prevent abuse.

*   **Max Submissions:**
    *   Unlike practice platforms, Code Royale limits a player to 5 official "Submits" per match. 
*   **Run vs Submit Cooldown:**
    *   "Run" (public test cases only): 3-second hard cooldown.
    *   "Submit" (hidden test cases, counts to win condition): 10-second hard cooldown.
*   **Queueing Submissions:**
    *   If a player clicks rapidly, the API must reject subsequent requests with a `429 Too Many Requests` status until the cooldown unlocks. Ignore button spams.

---

## 4. Penalty System

To prevent "brute forcing" test cases, players must be penalized for reckless submissions.

*   **Wrong Answer Penalty:**
    *   Every time a player clicks "Submit" and fails ANY hidden test case, their final Tie-Breaker runtime is penalized heavily (+5.0 seconds applied directly to their fastest runtime score).
    *   This forces players to think carefully rather than utilizing the server engine as a debugger.
*   **Spam Prevention:**
    *   Enforced by the submission cooldown APIs.
*   **Idle Timeout (AFK rule):**
    *   The browser client listens for mouse movements or keystrokes over the Monaco editor.
    *   If no input is detected for `60 seconds`, WS emits `warning_afk`.
    *   If no input for `90 seconds`, the server administratively kicks the player, instantly awarding a Win to the opponent.

---

## 5. Fairness Rules

*   **Problem Symmetry:** 
    *   Both players receive the precise identical problem description, identical constraints, and identical public/hidden test cases.
*   **Latency Compensation:**
    *   The ultimate source of truth is the backend's PostgreSQL UTC timestamp associated with the incoming HTTP request/WS payload for a "Submit" command. 
    *   We do NOT trust the client's local clock. 
*   **Language Equality Mapping:**
    *   We recognize Python memory/computation footprints are vastly historically slower than C++.
    *   The execution sandbox utilizes a baseline multiplier for the time limits based on historical averages (e.g., C++ max time = 1s; Python max time = 3s). Tie-breakers based on runtime are normalized against these multipliers so a Python coder can beat a C++ coder.

---

## 6. Anti-Cheat Considerations

A competitive platform without integrity is dead on arrival.

*   **Preventing Copy/Paste (MVP):**
    *   Frontend intercepts `paste` events. If the payload length exceeds 50 characters and did not originate from a `copy` event inside the IDE instance itself, it is discarded.
*   **Preventing Multi-Account Window Shopping:**
    *   If an IP address or machine fingerprint attempts to spectate or join a session while a parallel session is open, instantly ban both instances.
*   **Unusual Behavior Detection (Basic):**
    *   The backend engine stores "Keystrokes-per-Minute" (KPM) aggregated averages.
    *   If a submission jumps from 0 lines of code to 80 lines of mathematically perfect code in < 1 second, it flags the record in the DB as `IS_SUSPICIOUS=true`. An admin dashboard highlights these for manual review.

---

## 7. Match Termination Cases

*   **User Disconnects (Connection Drop):**
    *   *Behavior:* The server holds the session open. The opponent continues unaware (though their UI will show the enemy's network icon as red). Time continues ticking. If the user rejoins before time expires, they resume. If they fail to rejoin before 00:00, they lose on timeouts.
*   **Both Users Idle / Disconnect:**
    *   *Behavior:* If both WS connections drop simultaneously, the server immediately marks the match as ANNULLED. Neither player is penalized.
*   **Server Failure (Internal Panic):**
    *   *Behavior:* If the Execution Docker Swarm crashes, the session manager fires a `500 Server Error` WS event to both clients. The match is instantly wiped. "Server Instability Detected - Match Nullified". 

---

## 8. Edge Case Handling (VERY IMPORTANT)

*   **Simultaneous Submission (The Race Condition):**
    *   *Scenario:* Both players click Submit within 10 milliseconds of each other.
    *   *Handling:* The Node/Go backend must rely on a Redis Distributed Lock (e.g. Redlock) when recording the absolute winner. Whichever request acquires the timestamp lock first (down to the microsecond) is evaluated. If Player A passes, Player A is crowned winner, and Player B's evaluation returns a "Match Already Over" exception.
*   **Submit Then Disconnect:**
    *   *Scenario:* Player hits Submit, but their internet cuts out before receiving the payload.
    *   *Handling:* The backend MUST process the payload regardless of client state. If it passes, the Match is logged as a Win for that player. Upon reconnect minutes later, the UI fetches their match history and reads the result.
*   **Execution Server Delay:**
    *   *Scenario:* The queue to Docker execution workers backs up. "Submit" is spinning for 15 seconds.
    *   *Handling:* The main match timer PAUSES for any execution wait time exceeding 3.0 seconds to prevent a player losing unfairly simply because they were trapped in an evaluation spinner.

---

## 9. Future Game Extensions

These features directly alter the rules of the core loop and should be scoped specifically when requested.

*   **Power-ups / Modifiers:**
    *   "Blindness" -> Pay 15 coins to blur the opponent's screen for 5 seconds.
    *   "Reverse Gravity" -> Flips the opponent's IDE upside down. (Highly controversial; may ruin competitive integrity; recommend keeping to a specific "Arcade" mode).
*   **Difficulty Selection / Problem Vetoing:**
    *   Pre-match phase where users are presented with 3 problem categories (e.g., Dynamic Programming, Matrices, String Manipulation). Each player bans one category, forcing the remaining category.
*   **Ranked vs. Casual:**
    *   Separate matchmaking queues. Casual mode removes Submission counts, removes time limits, and has zero Elo impact. Used exclusively for practice against a human without the anxiety penalty.
