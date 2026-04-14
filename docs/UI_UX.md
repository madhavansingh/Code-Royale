# Code Royale: UI/UX & Visual Design Philosophy

**Document Status:** Approved for Core Execution
**Audience:** Frontend Engineers, UI/UX Designers

---

## 1. Design Philosophy

**Visual Identity: Cyberpunk / Neon-Gaming Hybrid**
Code Royale distances itself entirely from the sterile, white-spaced, corporate aesthetics of traditional coding interview platforms. The visual language takes inspiration from high-intensity gaming environments (e.g., Valorant, Cyberpunk 2077, chess.com). 

*   **Dark Mode Native:** The platform solely operates in a deep, ultra-dark mode (`#0A0A0C`). Extended screen time for developers demands reduced eye strain, but more importantly, true black backgrounds allow neon accent colors to glow with "bloom" effects, creating a dramatic, high-stakes atmosphere.
*   **High Contrast over Subtle Depth:** Instead of soft drop-shadows, we use hard, 1px bright borders, high-contrast typography, and explicit color coding (Victory Green, Error Red, Warning Yellow) to ensure readability during panicked milliseconds.
*   **Psychological Impact:** A gaming aesthetic tricks the user’s brain into the "Flow State." The presence of glowing timers and sharp UI edges induces a micro-level of adrenaline, mimicking esports pressure.

---

## 2. Core Screens (VERY DETAILED)

### 🏠 Dashboard (The Lobby)
The entry point. It must feel like entering a multiplayer arena, not a SaaS app.

*   **Primary CTA (Play Button):** 
    *   Massive, pulsating, centered button. Neon cyan (`#00F0FF`) with a faint glow. On hover, the glow expands and emits a very subtle sci-fi hum (audio optional but recommended later).
*   **User Stats Module:** 
    *   Top left. Clean, distinct typography displaying Current Elo (e.g., `1450`), Global Rank (`#4,012`), and a visual badge (e.g., "Silver II" shield icon).
*   **Recent Matches:** 
    *   Right side-panel. A compressed list of the last 5 games showing opponent name, W/L status in vibrant Green/Red, and a "+24" rating delta.
*   **Leaderboard Preview:** 
    *   A rotating carousel highlighting the top 3 Grandmasters globally.

### ⚔️ Battle Screen (MOST IMPORTANT)
The ultimate arena. Layout must prioritize absolute focus.

*   **Layout:**
    *   **LEFT (60% width):** Monaco Editor. Edge-to-edge. No distracting padding. Line numbers in low-contrast grey.
    *   **RIGHT (40% width):** The "Situation Room" sidebar.
    *   **TOP NAV:** Minimalist. Player 1 Name (Left) vs Player 2 Name (Right). Centered is the Global Match Timer in Monospace font.
    *   **BOTTOM NAV:** Action bar. "Run" (Grey/Blue) and "SUBMIT" (Bright Neon Red/Pink) buttons.
*   **Opponent Progress (Right Sidebar):**
    *   A vertical progress bar or segmented blocks (10 blocks for 10 test cases). As the opponent passes them, they slam into place with an easing bounce animation, turning bright green. 
*   **Animations & Feedback:**
    *   When the timer drops below 60 seconds, the timer text turns Red and pulses subtly like a heartbeat.
    *   Syntax errors or TLE failures trigger a very brief screen shake or a red border flash around the Monaco instance.

### 🏆 Result Screen (The Aftermath)
*   **Winner Highlight:** 
    *   Massive typography overlay: "VICTORY" or "DEFEAT" sliding in with cinematic weight.
*   **Stats Comparison:** 
    *   Two columns (User vs Opponent). Animated counters rolling up from 0 to display Execution Time (ms) and Test Cases Passed.
*   **Rating Change Animation:** 
    *   The "Elo Bar" fills or depletes. E.g., `1450 -> 1474`. The `+24` floats up and fades out. 

### 👤 Profile Page
*   **Layout:**
    *   Banner image at the top (customizable unlocks).
    *   A GitHub-style contribution heat-map, but displaying "Matches Played" per day.
    *   **Achievements:** Metallic tokens/badges locked and unlocked across a grid (e.g., "Win 5 times with C++", "Beat a higher-ranked opponent").

---

## 3. UX Details (CRITICAL)

*   **Loading States:** No native browser spinners. Use glowing progress lines running across the top of elements (like YouTube's page loader), or minimal geometric shape transformations.
*   **Error States:** Errors (like "Server Disconnected") must look like system overrides—red monospace font against black, rather than generic modal popups.
*   **Empty States:** An empty match history shouldn't say "Nothing here." It should challenge the user: "The arena awaits. Play your first match."
*   **Micro-interactions:** 
    *   Hovering over buttons uses a "scanline" wipe effect or a border-radius snap.
    *   Clicking "Submit" depresses the button visually and locks it with a mechanical "CHUNK" easing.

---

## 4. Design System

*   **Colors (Hex Codes):**
    *   *Background (Void):* `#050505`
    *   *Surface (Panels):* `#111114`
    *   *Primary (Neon Cyan):* `#00F0FF` (used for standard actions, queue button)
    *   *Danger / Submit (Neon Pink/Red):* `#FF0055`
    *   *Success (Neon Green):* `#39FF14`
    *   *Text Default:* `#E0E0E0`
    *   *Text Muted:* `#6B6B76`
*   **Typography:**
    *   *Headers & Displays:* `Space Grotesk` or `Outfit` (technological, slight geometric feel).
    *   *Editor & Numbers:* `JetBrains Mono` or `Fira Code` (strictly monospaced to align timer characters perfectly).
*   **Spacing:** 
    *   Strict 8px grid system. No arbitrary padding. Dense information displays.
*   **Button Styles:** 
    *   Square corners with perhaps a single 45-degree angled corner crop to evoke a sci-fi HUD feel. No soft, rounded pill buttons.
*   **Component System:**
    *   All panels utilize `backdrop-filter: blur(8px)` with semi-transparent backgrounds to layer information.

---

## 5. Animation Guidelines

*   **Match Start Countdown:** 
    *   A massive `3... 2... 1...` taking over the entire screen. Each number scales down rapidly from 200% size, slamming into the center with 0-opacity-to-100% easing.
*   **Transitions:** 
    *   Page transitions should be wiped or instant, utilizing Framer Motion or CSS transforms to move panels in from off-axis horizontally.
*   **Result Reveal:** 
    *   A deliberate, dramatic 1-second pause on Submission before displaying the result, artificially extending the suspense.

---

## 6. Responsiveness

*   **Desktop-First:** 
    *   Code Royale is a desktop-native experience. You cannot realistically write C++ algorithms on an iPhone under pressure. The entire UI is built for ultrawide and 1080p monitors.
*   **Tablet Support:** 
    *   Functional, but unoptimized. 
*   **Minimal Mobile Support:** 
    *   The mobile view simply displays the user's Profile, Leaderboards, and Friends list. Attempting to click "Play" on mobile prompts an alert: "Matchmaking requires a desktop interface."

---

## 7. Accessibility

*   **Readable Fonts:**
    *   Despite the neon colors, glowing text must maintain a WAIC contrast ratio of at least 4.5:1 against the ultra-dark backgrounds.
*   **Keyboard Navigation:** 
    *   Users must be able to hit `Cmd/Ctrl + Enter` to Submit Code, and `Cmd/Ctrl + Shift + R` to Run, avoiding forcing their hands off the keyboard during a match.
