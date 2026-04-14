# Product Requirements Document (PRD): Code Royale

**Document Version:** 1.0  
**Status:** Draft  
**Product:** Code Royale  
**Date:** April 2026

---

## 1. Vision & Mission

**Long-term Vision (5–10 years)**  
To engineer the definitive global esports platform for software engineering. We envision elevating algorithmic problem-solving and coding from a static, solitary workflow into a globally celebrated, high-adrenaline spectator sport. Code Royale will become the place where top engineers are recognized, ranked, and drafted by elite companies with the same rigor and fanfare as professional athletes in traditional sports.

**Why This Product Exists**  
Coding practice has inherently become isolated. Existing platforms treat algorithmic problem-solving like taking a standardized test in a sterile room. Code Royale exists to inject adrenaline, human connection, and visceral, head-to-head competition into developer skill enhancement. 

**What Problem It Solves (Deep Analysis)**  
1. **The "Grind" Fatigue:** Platforms like LeetCode and HackerRank feel like homework. They are necessary evils rather than enjoyable daily habits. 
2. **Lack of Practical Pressure:** Solving an algorithm in a vacuum does not simulate real-world cognitive load—such as an ongoing production outage, a tight sprint deadline, or a high-stakes whiteboard interview.
3. **Asynchronous Validation:** Engineers write code, submit it to a void, and wait. There is no immediate stakes and no real-world relativity in the moment of creation.

**Why Current Platforms Are Insufficient**  
Current sites are static, transactional, and lack a viral game loop. They do not successfully leverage human psychology—specifically, the dual drivers of social comparison and immediate gratification—that powers modern multiplayer games (e.g., Valorant, Chess.com).

---

## 2. Target Users (DETAILED PERSONAS)

### Persona 1: The Competitive Coder (The "Sweat")
* **Profile:** College student or competitive programming veteran (ICPC, Codeforces).
* **Goals:** To climb global leaderboards, hit the highest rank (e.g., "Grandmaster"), and flex their algorithmic superiority.
* **Pain Points:** Traditional competitive programming platforms have archaic UX, long wait times between official contests, and lack immediate 1v1 adrenaline.
* **Behavior Patterns:** Logs in daily. Prefers short bursts of high-intensity play. Obsessed with code runtime metrics, edge-case optimization, and visual rank updates.
* **What Makes Them Stay or Leave:** Stays for seamless matchmaking and mathematically pristine Elo systems. Leaves if server latency is high, test cases are flawed, or the platform feels "pay-to-win."

### Persona 2: The Interview Prep Grind (The "Job Seeker")
* **Profile:** Mid-level engineer or bootcamp grad actively applying to FAANG/tier-1 tech companies.
* **Goals:** To pass high-anxiety technical interviews and identify weak spots in data structures and algorithms quickly.
* **Pain Points:** Blanking out during actual interviews because they are accustomed to solving problems with zero time or social pressure.
* **Behavior Patterns:** Surges in usage 1-2 months prior to interviews. Prefers to thoroughly review their opponent's code and alternative solutions post-match.
* **What Makes Them Stay or Leave:** Stays for problem sets that accurately mirror real-world interview questions. Leaves if matchmaking consistently pairs them with unbeatable veterans, causing frustration instead of education.

### Persona 3: Rectuiter / Evaluator (The "Scout" - Future Persona)
* **Profile:** Technical recruiter or Engineering Manager looking to hire proven talent.
* **Goals:** To identify top talent who not only write optimal code but also perform well under cognitive load.
* **Pain Points:** Resumes are noise; take-home assignments are easily cheated via LLMs; traditional technical screens are biased, expensive, and stressful.
* **Behavior Patterns:** Looks for verified match histories, consistency over time, and replay logs of how a candidate reacts to a failing test case.
* **What Makes Them Stay or Leave:** Stays for transparent, uncheatable skill velocity metrics. Leaves if the platform lacks anti-cheat protections or ATS (Applicant Tracking System) integrations.

---

## 3. Problem Statement (VERY DEEP)

**Why Coding Platforms Are Boring/Static**  
Traditional coding websites operate on a single-player paradigm where the feedback loop is strictly Human-to-Machine. Without the dynamism, unpredictability, and emotion of human interaction, the experience regresses from a "game" into a "chore."

**Lack of Real-Time Competition**  
Currently, "competitive programming" involves submitting answers to a central judge and watching a leaderboard update hours later. There is no visceral sensation of an opponent breathing down your neck. You do not see someone else complete test cases in real-time, removing the adrenaline spike that comes from neck-and-neck racing.

**Lack of Engagement and Retention**  
Because solving algorithmic problems on traditional platforms feels like work, users only return when forced by external pressures (e.g., impending interviews). The absence of a daily, engaging core loop means organic, day-to-day retention is abysmal compared to modern multiplayer games. 

**Psychological Gaps in Existing Platforms**  
Existing platforms neglect "Flow State" triggers: clear dynamic goals, immediate feedback, and a perfect balance between challenge and skill (achieved via matchmaking). Furthermore, they fail to leverage the thrill of mastery displayed publicly, reducing the psychological drive to improve.

---

## 4. Solution Overview

**Code Royale Solves These Issues By Gamifying The Core Act Of Coding:**

* **Engagement (Competition):** By introducing instant 1v1 matchmaking, the user is immediately thrust into a duel. The peripheral presence of a live opponent tracking against the same test cases elevates the stakes.
* **Retention (Game Loops):** Incorporating modern gaming metagames—daily streaks, seasonal ranks, visual progression, cosmetic rewards (e.g., IDE themes, profile badges), and an immediate "Queue Again" mechanism—transforms practice into a dopamine-driven habit.
* **Skill Growth (Practice + Pressure):** Real-time pressure forces engineers to write cleaner code faster and debug intuitively. It builds muscle memory for resolving syntax errors under duress, mimicking a live production outage or a high-stakes whiteboard interview.
* **Social Interaction (Friends, Challenges):** Users can taunt via emotes, challenge rivals directly, and watch live streams of high-Elo matches, building a community and social graph around the platform.

---

## 5. Core User Journey (STEP-BY-STEP)

**1. User Opens App (The Hook)**
* *Action:* Lands on a sleek, dark-mode/cyberpunk-themed dashboard.
* *Emotion:* Anticipation, excitement.
* *Friction Points:* Long load times or mandatory complex sign-ups.
* *UX Expectation:* 1-click GitHub/Google Auth; instantly visible "Play Now" CTA.

**2. Clicks "Play" (Matchmaking)**
* *Action:* System searches for a player with a similar Elo rating. Screen shows visual match hunting with dramatic UI effects.
* *Emotion:* Nervous excitement, heartbeat elevation.
* *UX Expectation:* Wait time should be strictly under 30 seconds.

**3. Match Starts (The Drop)**
* *Action:* 3, 2, 1 countdown. The problem statement reveals simultaneously for both players.
* *Emotion:* Immediate focus, adrenaline spike ("Flow State").
* *UX Expectation:* Clean IDE on left, problem specs on right. A live progress bar showing the opponent's testcase completion status.

**4. Solves Problem (The Battle)**
* *Action:* Frantic typing. User runs code against public test cases to verify logic.
* *Emotion:* Mix of panic and confidence. Seeing the opponent pass 3/10 test cases triggers a rush of urgency.
* *UX Expectation:* Zero-latency typing, auto-complete enabled (but not LLM assistance), crisp terminal output.

**5. Submits (The Climax)**
* *Action:* Final submission is dispatched to the backend judge against hidden test cases.
* *Emotion:* Heart-in-mouth anxiety while processing wheels spin.

**6. Wins/Loses (The Resolution)**
* *Action:* Massive "VICTORY" or "DEFEAT" overlay. Animation of Elo rank increasing or decreasing.
* *Emotion:* Euphoria (Win) or Frustration/Determination (Loss).

**7. Sees Results & Queues Again (The Loop)**
* *Action:* Post-match screen compares execution time, memory usage, and side-by-side code diffs.
* *Emotion:* The "just one more game" itch. Curiosity regarding how the opponent optimized their solution.
* *UX Expectation:* 1-click requeue without returning to the main menu.

---

## 6. Feature Breakdown (VERY DETAILED)

### MVP Features (Phase 1)

**1. 1v1 Matchmaking**
* *Description:* Elo-based queueing system matching players against opponents of similar skill.
* *Why it matters:* Core to the experience. Uneven matches destroy retention (losers quit, winners get bored).
* *Edge cases:* Extreme Elo ratings with no matching players online. (Fallback: expand Elo bounds dynamically over time).
* *Failure scenarios:* Players stuck in queue indefinitely or connection drops during the match.

**2. Real-Time Editor**
* *Description:* Embedded Monaco/CodeMirror editor that feels like VS Code natively in the browser.
* *Why it matters:* If the IDE experience is clunky, developers will immediately abandon the platform.
* *Edge cases:* Handling exotic keybindings (Vim/Emacs), handling loss of network connectivity during typing.
* *Failure scenarios:* Editor lagging during rapid typing.

**3. Timer-Based Battles**
* *Description:* Each match has a hard time limit (e.g., 15 minutes for Easy, 30 for Medium). 
* *Why it matters:* Forces completion, prevents hostage situations where one player refuses to submit.
* *Failure scenarios:* Timer desync between clients (requires server-authoritative timestamps).

**4. Code Execution & Test Cases**
* *Description:* Secure, sandboxed backend code execution engine supporting primary languages (Python, JS, C++, Java, Rust). 
* *Why it matters:* Determines the winner. Must be highly scalable and perfectly secure against malicious payloads.
* *Edge cases:* Infinite loops from users. 
* *Failure scenarios:* Execution engine crashes, causing false "Timeout" errors for correct code.

**5. Live Opponent Progress**
* *Description:* A visual bar indicating the opponent's status (e.g., "Compiling...", "Passed 3/10", "Failed Test 4").
* *Why it matters:* Drives the competitive adrenaline. 
* *Failure scenarios:* WebSocket drops causing the progress bar to freeze.

**6. Result Screen**
* *Description:* Side-by-side comparison of user vs. opponent code, time complexity, and memory usage.
* *Why it matters:* Facilitates learning post-match. 
* *Edge cases:* Neither player finishes in time (calculate tiebreakers based on testcases passed).

**7. Basic Rating System**
* *Description:* Standard Elo system updating immediately post-match.
* *Why it matters:* Provides a sense of progression and stakes.

### Phase 2 Features

* **Leaderboards:** Global, regional, and friends-only leaderboards. Drives the "Sweat" persona.
* **Friends System:** Ability to add opponents post-match, send DMs, and see online status.
* **Direct Challenges:** Sending a custom match invite to a friend with configurable difficulty parameters.
* **Match History:** A permanent ledger of matches, replays, and win-rates for users to track improvement.
* **Profiles:** Public-facing pages showcasing rank badges, favorite languages, and win/loss records.

### Future / God-Level Features

* **Team Battles (2v2, 3v3):** Collaborative multiplayer where users share an IDE or delegate functions.
* **Spectator Mode:** Live-streaming of Top 500 matches with built-in chat functions (Twitch/esports style).
* **Replay System:** "God-view" playback of a match showing character-by-character typographics of both players simultaneously.
* **AI Coaching:** Post-match AI analysis pointing out exactly where time was wasted or which algorithm could be improved.
* **Tournament System:** Automated bracketed weekend tournaments with prize pools or exclusive profile cosmetics.
* **Daily Missions:** "Win 3 matches as Python" or "Defeat an opponent using less memory."

---

## 7. Game Mechanics (IMPORTANT)

**Win Conditions:**
1. First player to pass 100% of hidden test cases wins immediately.
2. If the time expires, the player with the most test cases passed wins.
3. If tied on test cases, the user with the most optimal Big-O (execution time + memory footprint) wins.

**Submission Rules:**
* Players can "Run" code against public test cases infinitely.
* Players must explicitly "Submit" code against hidden test cases. 

**Penalties:**
* *Wrong Answers:* Submitting a wrong answer adds a flat time penalty (e.g., +10 seconds to final execution time tie-breaker) to discourage spam-submitting.
* *AFK Penalty:* If no keystrokes are registered for 60 seconds, the user forfeits and receives a double Elo penalty.

**Time Constraints:**
* Strictly enforced by the server. 15 minutes (Easy), 30 minutes (Medium), 45 minutes (Hard).

**Fairness Rules:**
* Problem sets must have an equal distribution of languages. 
* "Language Handicapping" handling: Python is naturally slower than C++; the execution engine must allocate specific baseline time multipliers per language regarding O(N) performance so a C++ user doesn't win a tie-breaker automatically.

---

## 8. Engagement & Retention Strategy

**Why Users Return Daily:**
* **Instant Gratification:** Finding a match and competing in <15 minutes fits easily into a lunch break or late-night session.
* **Addiction Loops:** Visual rank progression, distinct sound effects on victories, and unlocking profile badges trigger standard gaming dopamine pathways.
* **Competitive Ranking Psychology:** Players hate ending on a loss. The immediate "Queue Again" button exploits the "gamer's tilt" phenomenon to drive session lengths.
* **Social Pressure:** Leaderboard decay mechanisms (losing rank if inactive for 7 days) and notifications ("Your friend just passed your rating!") drive habitual logins.

---

## 9. Success Metrics (VERY IMPORTANT)

* **DAU / MAU:** Daily Active Users & Monthly Active Users. The true North Star of platform health.
* **Day 1 / Day 7 / Day 30 Retention Rate:** Measures how sticky the game loop is. Target: >40% D7 retention.
* **Match Completion Rate:** Percentage of matches that end organically vs. disconnects/rage-quits. (Target: >95%).
* **Average Session Time:** Number of consecutive matches played. (Target: 3-4 matches / 45-60 minutes).
* **Queue Wait Time:** Median time from clicking "Play" to match start. Must stay < 30 seconds.
* **Win/Loss Distribution:** Verifying the Elo system correctly forces a ~50% win rate for established users over time.

---

## 10. Competitive Analysis

**Coding Practice Platforms (LeetCode, HackerRank, CodeSignal)**
* *What they do well:* Massive, high-quality question banks. Industry standard for interview preparation. Excellent editorial solutions.
* *What they lack:* Synchronous, real-time engagement. They are static, boring, and feel like homework.
* *How Code Royale is different:* Implements real-time pressure, live opponents, and video-game UI to make the act of solving the problem inherently thrilling.

**Competitive Programming Platforms (Codeforces, AtCoder)**
* *What they do well:* Highly respected mathematical rating systems. Extreme prestige among elite coders.
* *What they lack:* Modern UX. Their platforms look like Web 1.0. Contests are often scheduled weekly rather than available instantly on-demand.
* *How Code Royale is different:* Provides extreme accessibility, instantaneous "drop-in" matchmaking, and a slick, modern interface.

---

## 11. Risks & Challenges

**Technical Risks:**
* *Real-Team Sync:* WebSocket architecture must be extraordinarily robust. Dropped packages during a high-stakes match will cause immense user rage.
* *Code Execution:* Executing thousands of arbitrary, untrusted user code snippets concurrently requires robust container orchestration (e.g., Docker, gVisor) to prevent malicious sandbox escapes and maintain sub-second response times.

**Cheating Risks:**
* Exploitation via LLMs (ChatGPT / GitHub Copilot).
* *Mitigation:* Aggressive copy-paste detection, tab-focus tracking, and heuristic analysis on typing speed (e.g., pasting 50 lines of code instantly flags the account).

**Scaling Issues:**
* Sudden spikes in DAU could overload the code execution engine, leading to false "Time Limit Exceeded" errors for valid user code. 

**User Drop-off:**
* The "Ladder Anxiety" problem. Users reach a rank they are proud of and stop playing out of fear of losing it.
* *Mitigation:* Introduce unranked (casual) modes and season resets with permanent badge rewards.

---

## 12. Assumptions

**User Behavior Assumptions:**
* We assume developers actually *want* their practice gamified, and that the stress of a ticking clock is perceived as "fun" rather than "toxic."
* We assume a significant portion of users will play organically strictly for entertainment, not just when interviewing.

**Technical Assumptions:**
* We assume we can provision code execution sandboxes with cold-start times effectively at zero to support seamless match starts.
* We assume modern browser WebSocket connections are stable enough to support un-interrupted 30-minute stateful sessions globally.

**Growth Assumptions:**
* High virality expectation: Engineers will invite their friends/coworkers to directly challenge them.
* Influencer/Streamer viability: The platform is visually interesting enough that Tech YouTubers and Twitch Developers will stream themselves playing it, acting as a massive free acquisition channel.

---

## 13. Future Vision (BIG THINKING)

* **Global Esports Ecosystem:** High-production in-person LAN tournaments (e.g., an arena filled with spectators watching coding matchups on jumbotrons, modeled after League of Legends World Championships).
* **The Ultimate Hiring Platform:** Companies pay premium bounties to sponsor custom tournaments. Recruiters bypass traditional interviews entirely, drafting candidates based directly on their Code Royale rank and replay history.
* **Educational Integration:** University computer science departments use internal, private Code Royale ecosystems to grade students based on speed and accuracy. 
* **Corporate Rivalry Tournaments:** Officially sanctioned battles between tech giants (e.g., Top 5 Google Engineers vs. Top 5 Stripe Engineers).
