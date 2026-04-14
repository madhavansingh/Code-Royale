# Code Royale: Database Schema & Data Layer Architecture

**Document Status:** Approved for Core Execution
**Audience:** DBA, Backend Engineers, Data Engineers

---

## 1. Database Overview

**Database Engine:** PostgreSQL 16+

**Why PostgreSQL?**
Code Royale relies on transactional integrity above all. When a match ends, the outcome must perfectly synchronize across `matches`, `submissions`, and `users` (updating Elo ratings) simultaneously. PostgreSQL’s ACID compliance, robust locking mechanisms, and advanced indexing (B-Tree, partial indexes) make it the optimal choice. JSONB support also allows storing unstructured data (like raw execution logs) without moving to a NoSQL database.

**Normalization vs Performance Trade-offs:**
The database is generally in 3rd Normal Form (3NF) to ensure data integrity. However, performance concessions are made. For example, `users.rating` is denormalized and continuously updated alongside inserts into `ratings_history`. This allows the Global Leaderboard API to simply `ORDER BY rating DESC` rather than aggregating an expensive sum of historical matches.

---

## 2. CORE TABLES (VERY DETAILED)

All tables use `UUID` for primary keys to prevent ID enumeration/scraping and ensure uniqueness across potential database sharding in the future.

### 👤 `users`
Core table storing identities and rolling aggregates.

```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(32) NOT NULL,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255),          -- Nullable if OAuth is used
    auth_provider VARCHAR(20) DEFAULT 'local', 
    rating INTEGER NOT NULL DEFAULT 1200, 
    matches_played INTEGER NOT NULL DEFAULT 0,
    wins INTEGER NOT NULL DEFAULT 0,
    losses INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT unique_username UNIQUE (username),
    CONSTRAINT unique_email UNIQUE (email),
    CONSTRAINT valid_rating CHECK (rating >= 0)
);
```
**Indexes:** 
*   `CREATE INDEX idx_users_rating ON users (rating DESC);` (Critical for leaderboards)

### ⚔️ `matches`
Tracks the lifecycle and ultimate result of a confrontation.

```sql
CREATE TYPE match_status AS ENUM ('QUEUEing', 'ACTIVE', 'COMPLETED', 'ANNULLED');

CREATE TABLE matches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    player1_id UUID NOT NULL REFERENCES users(id),
    player2_id UUID NOT NULL REFERENCES users(id),
    problem_id UUID NOT NULL,            -- Reference to problems table
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    end_time TIMESTAMP WITH TIME ZONE,
    winner_id UUID NULL REFERENCES users(id), -- NULL means draw or annulled
    status match_status NOT NULL DEFAULT 'ACTIVE',
    tie_breaker_reason VARCHAR(50) NULL, -- e.g., "TIME_COMPLEXITY", "ALL_PASSED"
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT check_players_differ CHECK (player1_id != player2_id)
);
```
**Indexes:** 
*   `CREATE INDEX idx_matches_player1 ON matches (player1_id);`
*   `CREATE INDEX idx_matches_player2 ON matches (player2_id);`
*   `CREATE INDEX idx_matches_status ON matches (status) WHERE status = 'ACTIVE';`

### 🧪 `submissions`
Ledger of every formal submission attempt. Public test 'Runs' are NOT persisted here.

```sql
CREATE TYPE submission_result AS ENUM ('PASS', 'FAIL', 'TLE', 'MLE', 'COMPILE_ERROR', 'SERVER_ERROR');

CREATE TABLE submissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    match_id UUID NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id),
    code TEXT NOT NULL,
    language VARCHAR(20) NOT NULL,
    result submission_result NOT NULL,
    test_cases_passed INTEGER NOT NULL DEFAULT 0,
    total_test_cases INTEGER NOT NULL,
    runtime_ms INTEGER NULL,            -- NULL if compilation failed
    memory_kb INTEGER NULL,
    execution_logs JSONB NULL,        -- Array of objects for specific test case diffs
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    -- NO updated_at; records are immutable.
);
```
**Indexes:** 
*   `CREATE INDEX idx_submissions_match ON submissions (match_id);`

### 📊 `ratings_history`
Append-only ledger guaranteeing Elo integrity and providing historical sparkline data for profiles.

```sql
CREATE TABLE ratings_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    match_id UUID NOT NULL REFERENCES matches(id),
    rating_before INTEGER NOT NULL,
    rating_after INTEGER NOT NULL,
    rating_change INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```
**Indexes:** 
*   `CREATE INDEX idx_ratings_hist_user ON ratings_history (user_id, created_at DESC);`

### 🤝 `friendships`
Bidirectional social graph linking.

```sql
CREATE TYPE friendship_status AS ENUM ('PENDING', 'ACCEPTED', 'BLOCKED');

CREATE TABLE friendships (
    requester_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    addressee_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status friendship_status NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    PRIMARY KEY (requester_id, addressee_id),
    CONSTRAINT prevent_self_friend CHECK (requester_id != addressee_id)
);
```

---

## 3. RELATIONSHIPS

*   **Users ↔ Matches:** One-to-Many. `matches.player1_id` and `matches.player2_id` act as dual un-directional links back to users.
*   **Matches ↔ Submissions:** One-to-Many. `ON DELETE CASCADE` is set because submissions are entirely useless without their parent match wrapping context.
*   **Users ↔ Ratings_History:** One-to-Many. If a match is annulled retroactively by an admin due to cheating, the history table provides the exact chronological audit log required to replay Elo recalculations.

---

## 4. INDEXING STRATEGY

Performance relies on covering specific WHERE and ORDER BY clauses heavily utilized by the API.

*   `idx_users_rating`: Supports `SELECT * FROM users ORDER BY rating DESC LIMIT 100` resulting in instant leaderboards without filtering sequentially.
*   `idx_ratings_hist_user`: A composite index on `(user_id, created_at DESC)`. Used on the profile page to render the last 50 matches. Avoids global table scans.
*   **Partial Indexes:** 
    *   `CREATE INDEX idx_active_matches ON matches (id) WHERE status = 'ACTIVE'` -> Crucially optimizes the background worker that sweeps for "orphaned" active matches if a server crash occurs.

---

## 5. QUERY PATTERNS

**Scenario 1: Fetch User Profile Stats**
```sql
-- Fast denormalized lookup
SELECT username, rating, wins, losses, matches_played
FROM users 
WHERE id = $1 AND is_active = true;
```

**Scenario 2: Fetch Last 10 Match History for User X**
```sql
SELECT 
    m.id, m.start_time, m.winner_id,
    rh.rating_change, rh.rating_after
FROM matches m
INNER JOIN ratings_history rh ON m.id = rh.match_id
WHERE (m.player1_id = $1 OR m.player2_id = $1)
  AND m.status = 'COMPLETED'
ORDER BY m.start_time DESC
LIMIT 10;
```

---

## 6. DATA CONSISTENCY

**Transactions for Match Completion:**
A match end event initiates a complex, multi-table update. It must be wrapped in a strict SQL `SERIALIZABLE` or `REPEATABLE READ` transaction block to guarantee atomic behavior.

```sql
BEGIN;

-- 1. Lock the match row to prevent race condition simultaneous update
SELECT * FROM matches WHERE id = $1 FOR UPDATE;

-- 2. Update match status
UPDATE matches SET status = 'COMPLETED', end_time = NOW(), winner_id = $2 WHERE id = $1;

-- 3. Calculate Elo in Application Code...

-- 4. Update Users (Player 1)
UPDATE users SET rating = $new_rating1, wins = wins + 1, matches_played = matches_played + 1 WHERE id = $2;

-- 5. Insert Ledger Player 1
INSERT INTO ratings_history (...) VALUES (...);

-- 6. Update Users (Player 2)
UPDATE users SET rating = $new_rating2, losses = losses + 1, matches_played = matches_played + 1 WHERE id = $3;

-- 7. Insert Ledger Player 2
INSERT INTO ratings_history (...) VALUES (...);

COMMIT;
```

---

## 7. FUTURE TABLES

Deferred for phase iterations.

*   **`tournaments`:** Table tracking structured brackets event details, prize pools.
*   **`teams`:** For 2v2 functionality, aggregating user IDs into a Team UUID which itself possesses an Elo rating independent of the constituent members.
*   **`achievements`:** `user_id`, `achievement_type` (Enum: e.g. "WIN_STREAK_5"), `unlocked_at`.
