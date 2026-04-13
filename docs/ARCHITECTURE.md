# SkillWin - Skill-Based Gaming & Property Reward Platform

## Complete System Architecture Specification

**Version:** 1.0
**Date:** April 2026
**Status:** Architecture Design Phase

---

## Table of Contents

1. [System Overview](#1-system-overview)
2. [Tech Stack & Architecture](#2-tech-stack--architecture)
3. [Database Schema](#3-database-schema)
4. [API Structure](#4-api-structure)
5. [Admin Dashboard Design](#5-admin-dashboard-design)
6. [User Flows](#6-user-flows)
7. [Security & Compliance](#7-security--compliance)
8. [MVP Development Plan](#8-mvp-development-plan)

---

## 1. System Overview

### 1.1 What Is SkillWin?

A legally compliant, 100% skill-based competitive gaming platform where players pay a **Tournament Participation Fee** to compete in pure-skill games (Chess, Quiz, Strategy). Top performers win **real estate properties** as prizes.

**Key Differentiator:** Properties are pre-secured and pre-verified by admin before any tournament launches — prize is NOT funded by pooled entry fees.

### 1.2 Business Model

```
┌─────────────────────────────────────────────────────────────┐
│                    REVENUE MODEL                            │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Property Owner                                             │
│       │                                                     │
│       ├── Lists property (e.g. ₹50L market value)           │
│       ├── Platform sets "Prize Worth" = ₹65L (with margin)  │
│       └── Platform charges service fee to owner              │
│                                                             │
│  Players                                                    │
│       │                                                     │
│       ├── Pay Tournament Participation Fee (e.g. ₹999)      │
│       ├── Compete in skill-based games                      │
│       └── Winner gets the property                          │
│                                                             │
│  Revenue Streams:                                           │
│       ├── 1. Service fee from property owners                │
│       ├── 2. Tournament participation fees                   │
│       └── 3. Premium features (analytics, coaching)          │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### 1.3 High-Level Architecture

```
                           ┌──────────────┐
                           │   Cloudflare  │
                           │   CDN + WAF   │
                           └──────┬───────┘
                                  │
                    ┌─────────────┼─────────────┐
                    │             │             │
              ┌─────▼─────┐ ┌────▼────┐ ┌─────▼─────┐
              │  Next.js   │ │ Flutter │ │  Flutter  │
              │  Web App   │ │ Android │ │    iOS    │
              └─────┬─────┘ └────┬────┘ └─────┬─────┘
                    │             │             │
                    └─────────────┼─────────────┘
                                  │
                           ┌──────▼───────┐
                           │   AWS ALB     │
                           │ Load Balancer │
                           └──────┬───────┘
                                  │
                    ┌─────────────┼─────────────┐
                    │             │             │
              ┌─────▼─────┐ ┌────▼────┐ ┌─────▼─────┐
              │  API       │ │  Game   │ │  WebSocket │
              │  Server    │ │  Server │ │  Server    │
              │ (NestJS)   │ │(NestJS) │ │ (Socket.io)│
              └─────┬─────┘ └────┬────┘ └─────┬─────┘
                    │             │             │
                    └─────────────┼─────────────┘
                                  │
                    ┌─────────────┼─────────────┐
                    │             │             │
              ┌─────▼─────┐ ┌────▼────┐ ┌─────▼─────┐
              │ PostgreSQL │ │  Redis  │ │Cloudflare │
              │  (RDS)     │ │ Cache   │ │    R2     │
              └────────────┘ └─────────┘ └───────────┘
```

---

## 2. Tech Stack & Architecture

### 2.1 Frontend

| Layer | Technology | Reasoning |
|-------|-----------|-----------|
| **Web** | **Next.js 14 (App Router)** | SSR for SEO (property pages), React ecosystem, fast dev |
| **Mobile** | **Flutter** | Single codebase for Android+iOS, excellent game UI perf, Dart is fast |
| **State Mgmt** | Zustand (web) / Riverpod (Flutter) | Lightweight, no boilerplate |
| **UI Library** | Tailwind CSS + shadcn/ui (web) | Consistent design system |
| **Real-time** | Socket.io-client | Reliable WebSocket with fallback |

### 2.2 Backend

| Layer | Technology | Reasoning |
|-------|-----------|-----------|
| **Framework** | **NestJS (TypeScript) + Fastify adapter** | Modular architecture, Fastify handles 3-5x more req/s than Express, built-in WebSocket support, guards/interceptors for auth, scalable |
| **ORM** | **Prisma** | Type-safe, auto-migration, excellent DX, introspection |
| **Real-time** | **Socket.io** | Rooms/namespaces for game sessions, auto-reconnect, binary support |
| **Queue** | **BullMQ (Redis-backed)** | Tournament processing, KYC jobs, notification dispatch |
| **Validation** | class-validator + class-transformer | DTO validation with decorators |

### 2.3 Infrastructure

| Layer | Technology | Reasoning |
|-------|-----------|-----------|
| **Database** | **PostgreSQL 16 (AWS RDS)** | ACID, JSONB for game state, full-text search, battle-tested |
| **Cache** | **Redis 7 (ElastiCache)** | Session store, leaderboard (sorted sets), rate limiting, pub/sub |
| **Storage** | **Cloudflare R2** | Zero egress fees (S3 charges $0.09/GB), S3-compatible API, edge-served from Indian PoPs (Mumbai, Delhi, Chennai) |
| **CDN** | **Cloudflare** | 10+ Indian PoPs, free unlimited bandwidth, WAF + DDoS included, cheaper than CloudFront |
| **Hosting** | **Vercel (Next.js) + AWS ECS Fargate (API/Game)** | Vercel for SSR frontend (Mumbai edge), Fargate for persistent WebSocket game servers (ap-south-1) |
| **CI/CD** | **GitHub Actions** | Free for public, tight GitHub integration |
| **Monitoring** | **Sentry + Grafana + Prometheus** | Error tracking + metrics + dashboards |
| **Logging** | **AWS CloudWatch + Loki** | Centralized log aggregation |

### 2.4 Third-Party Services

| Service | Provider | Purpose |
|---------|----------|---------|
| **Payments** | **Razorpay** | UPI, cards, net banking — best Indian gaming support |
| **KYC** | **Signzy / Digio** | Aadhaar eKYC, PAN verification, liveness check |
| **SMS/OTP** | **MSG91** | OTP delivery, transactional SMS |
| **Email** | **AWS SES** | Transactional emails at scale |
| **Notifications** | **Firebase Cloud Messaging** | Push notifications for mobile |

### 2.5 Cost Estimate (MVP — 6 months)

| Item | Monthly Cost |
|------|-------------|
| Vercel Pro (Next.js frontend) | ₹1,700 ($20) |
| AWS ECS Fargate (2 tasks: API + Game) | ₹2,500 ($30) |
| RDS PostgreSQL (db.t3.micro) | ₹1,250 ($15) |
| ElastiCache Redis (t3.micro) | ₹1,100 ($13) |
| Cloudflare R2 (10GB free, then $0.015/GB) | ₹0 |
| Cloudflare CDN (Free/Pro) | ₹0-1,700 |
| Razorpay | 2% per txn |
| Signzy KYC | ₹10-15/verification |
| MSG91 SMS/OTP | ₹850 ($10) |
| Sentry + Grafana Cloud (free tiers) | ₹0 |
| Domain + SSL | ₹1,000 |
| **Total (infra)** | **~₹8,400-10,000/month (~$100-120)** |

> Significantly lower than initial estimate due to: Cloudflare R2 (zero egress vs S3), Vercel free/pro tier, free monitoring tiers, and right-sized instances.

---

## 3. Database Schema

### 3.1 Entity Relationship Overview

```
┌─────────┐     ┌──────────────┐     ┌──────────┐
│  users  │────<│ kyc_documents│     │  wallets │
└────┬────┘     └──────────────┘     └────┬─────┘
     │                                     │
     │          ┌──────────────┐     ┌─────▼──────┐
     ├─────────<│player_lives  │     │transactions│
     │          └──────────────┘     └────────────┘
     │
     │          ┌──────────────┐     ┌────────────┐
     ├─────────<│tournament_   │────>│tournaments │
     │          │entries       │     └─────┬──────┘
     │          └──────────────┘           │
     │                               ┌────▼───────┐
     │          ┌──────────────┐     │ properties │
     ├─────────<│game_sessions │     └─────┬──────┘
     │          └──────┬───────┘           │
     │                 │              ┌────▼───────────┐
     │          ┌──────▼───────┐     │property_       │
     ├─────────<│game_moves    │     │documents       │
     │          └──────────────┘     └────────────────┘
     │
     │          ┌──────────────┐     ┌────────────┐
     └─────────<│fraud_flags   │     │admin_users │
                └──────────────┘     └─────┬──────┘
                                           │
                                     ┌─────▼──────┐
                                     │ audit_log  │
                                     └────────────┘
```

### 3.2 Complete Table Definitions

```sql
-- =============================================
-- 1. USERS & AUTHENTICATION
-- =============================================

CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username        VARCHAR(30) UNIQUE NOT NULL,
    email           VARCHAR(255) UNIQUE NOT NULL,
    phone           VARCHAR(15) UNIQUE NOT NULL,
    password_hash   VARCHAR(255) NOT NULL,
    display_name    VARCHAR(100),
    avatar_url      TEXT,
    date_of_birth   DATE NOT NULL,

    -- Status
    status          VARCHAR(20) DEFAULT 'active'
                    CHECK (status IN ('active','suspended','banned','deactivated')),
    kyc_status      VARCHAR(20) DEFAULT 'pending'
                    CHECK (kyc_status IN ('pending','submitted','verified','rejected')),
    email_verified  BOOLEAN DEFAULT FALSE,
    phone_verified  BOOLEAN DEFAULT FALSE,

    -- Stats (denormalized for perf)
    total_games     INT DEFAULT 0,
    total_wins      INT DEFAULT 0,
    win_rate        DECIMAL(5,2) DEFAULT 0.00,
    skill_rating    INT DEFAULT 1000,  -- ELO-like rating

    -- Geo-restriction
    state           VARCHAR(50),       -- For state-wise compliance
    pincode         VARCHAR(6),

    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW(),
    last_login_at   TIMESTAMPTZ
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_phone ON users(phone);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_skill_rating ON users(skill_rating DESC);
CREATE INDEX idx_users_state ON users(state);

-- =============================================
-- 2. KYC DOCUMENTS
-- =============================================

CREATE TABLE kyc_documents (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

    document_type       VARCHAR(20) NOT NULL
                        CHECK (document_type IN ('aadhaar','pan','voter_id')),
    document_number_enc VARCHAR(500) NOT NULL,  -- AES-256 encrypted
    document_hash       VARCHAR(64) NOT NULL,   -- SHA-256 for dedup check
    document_url        TEXT NOT NULL,           -- S3 presigned URL reference
    name_on_document    VARCHAR(200),

    -- Verification
    verification_status VARCHAR(20) DEFAULT 'pending'
                        CHECK (verification_status IN ('pending','verified','rejected','expired')),
    verified_by         UUID REFERENCES admin_users(id),
    verified_at         TIMESTAMPTZ,
    rejection_reason    TEXT,

    -- Auto-verification
    api_verified        BOOLEAN DEFAULT FALSE,  -- Signzy/Digio API result
    api_response        JSONB,                  -- Raw API response
    liveness_score      DECIMAL(5,2),           -- Face match score

    created_at          TIMESTAMPTZ DEFAULT NOW(),
    expires_at          TIMESTAMPTZ             -- Document expiry if applicable
);

CREATE UNIQUE INDEX idx_kyc_user_type ON kyc_documents(user_id, document_type);
CREATE INDEX idx_kyc_doc_hash ON kyc_documents(document_hash);  -- Duplicate detection

-- =============================================
-- 3. WALLETS & TRANSACTIONS
-- =============================================

CREATE TABLE wallets (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID UNIQUE NOT NULL REFERENCES users(id),

    balance         DECIMAL(12,2) DEFAULT 0.00 CHECK (balance >= 0),
    locked_balance  DECIMAL(12,2) DEFAULT 0.00 CHECK (locked_balance >= 0),
    -- locked = in-tournament, pending withdrawal

    total_deposited DECIMAL(14,2) DEFAULT 0.00,
    total_withdrawn DECIMAL(14,2) DEFAULT 0.00,
    total_won       DECIMAL(14,2) DEFAULT 0.00,
    total_fees_paid DECIMAL(14,2) DEFAULT 0.00,

    currency        VARCHAR(3) DEFAULT 'INR',

    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE transactions (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    wallet_id           UUID NOT NULL REFERENCES wallets(id),
    user_id             UUID NOT NULL REFERENCES users(id),

    type                VARCHAR(30) NOT NULL
                        CHECK (type IN (
                            'deposit','withdrawal',
                            'entry_fee','entry_fee_refund',
                            'prize_credit',
                            'bonus_credit','bonus_debit',
                            'tds_deduction',
                            'platform_fee'
                        )),

    amount              DECIMAL(12,2) NOT NULL,
    balance_before      DECIMAL(12,2) NOT NULL,
    balance_after       DECIMAL(12,2) NOT NULL,

    -- References
    tournament_id       UUID REFERENCES tournaments(id),
    reference_id        VARCHAR(100),          -- External payment ref

    -- Payment gateway
    gateway             VARCHAR(20),           -- razorpay
    gateway_txn_id      VARCHAR(100),
    gateway_order_id    VARCHAR(100),
    gateway_status      VARCHAR(20),

    -- Tax
    tds_amount          DECIMAL(10,2) DEFAULT 0,
    gst_amount          DECIMAL(10,2) DEFAULT 0,

    status              VARCHAR(20) DEFAULT 'pending'
                        CHECK (status IN ('pending','processing','completed','failed','reversed')),

    metadata            JSONB DEFAULT '{}',
    created_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_txn_wallet ON transactions(wallet_id);
CREATE INDEX idx_txn_user ON transactions(user_id);
CREATE INDEX idx_txn_type ON transactions(type);
CREATE INDEX idx_txn_created ON transactions(created_at DESC);
CREATE INDEX idx_txn_gateway ON transactions(gateway_txn_id);

-- =============================================
-- 4. PROPERTIES
-- =============================================

CREATE TABLE properties (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Owner Info
    owner_name          VARCHAR(200) NOT NULL,
    owner_phone         VARCHAR(15) NOT NULL,
    owner_email         VARCHAR(255),

    -- Property Details
    title               VARCHAR(300) NOT NULL,
    description         TEXT,
    property_type       VARCHAR(30) NOT NULL
                        CHECK (property_type IN ('flat','house','villa','plot','commercial','farmhouse')),

    -- Address
    address_line1       VARCHAR(500) NOT NULL,
    address_line2       VARCHAR(500),
    city                VARCHAR(100) NOT NULL,
    state               VARCHAR(50) NOT NULL,
    pincode             VARCHAR(6) NOT NULL,
    latitude            DECIMAL(10,8),
    longitude           DECIMAL(11,8),

    -- Dimensions
    area_sqft           DECIMAL(10,2) NOT NULL,
    area_gaj            DECIMAL(10,2) GENERATED ALWAYS AS (area_sqft / 9.0) STORED,

    -- Specs
    rooms               INT DEFAULT 0,
    bathrooms           INT DEFAULT 0,
    kitchens            INT DEFAULT 0,
    floors              INT DEFAULT 1,
    has_parking         BOOLEAN DEFAULT FALSE,
    has_garden          BOOLEAN DEFAULT FALSE,
    construction_year   INT,
    furnishing          VARCHAR(20) CHECK (furnishing IN ('unfurnished','semi','fully')),

    -- Pricing (CRITICAL)
    internal_price      DECIMAL(14,2) NOT NULL,  -- Actual property value (HIDDEN from users)
    prize_worth         DECIMAL(14,2) NOT NULL,  -- Public display value (includes margin)
    service_fee_pct     DECIMAL(5,2) NOT NULL,   -- Platform's service fee %
    service_fee_amount  DECIMAL(14,2) NOT NULL,  -- Calculated fee amount

    -- Photos (S3 URLs)
    photos              JSONB DEFAULT '[]',       -- [{url, caption, order}]
    cover_photo_url     TEXT,

    -- Status
    status              VARCHAR(20) DEFAULT 'draft'
                        CHECK (status IN ('draft','pending_review','verified','active','in_tournament','awarded','rejected')),

    -- Verification
    verified_by         UUID REFERENCES admin_users(id),
    verified_at         TIMESTAMPTZ,
    rejection_reason    TEXT,

    -- Tournament link
    tournament_id       UUID REFERENCES tournaments(id),
    awarded_to          UUID REFERENCES users(id),
    awarded_at          TIMESTAMPTZ,

    created_at          TIMESTAMPTZ DEFAULT NOW(),
    updated_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_prop_status ON properties(status);
CREATE INDEX idx_prop_city ON properties(city);
CREATE INDEX idx_prop_type ON properties(property_type);
CREATE INDEX idx_prop_prize ON properties(prize_worth);

CREATE TABLE property_documents (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id         UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,

    document_type       VARCHAR(30) NOT NULL
                        CHECK (document_type IN (
                            'sale_deed','registry',
                            'electricity_bill','house_tax',
                            'aadhaar','voter_id','pan',
                            'noc','encumbrance_cert',
                            'property_tax_receipt',
                            'other'
                        )),
    document_url        TEXT NOT NULL,           -- S3 URL
    file_name           VARCHAR(255),
    file_size_bytes     INT,

    verification_status VARCHAR(20) DEFAULT 'pending'
                        CHECK (verification_status IN ('pending','verified','rejected')),
    verified_by         UUID REFERENCES admin_users(id),
    verified_at         TIMESTAMPTZ,
    notes               TEXT,

    created_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_propdoc_property ON property_documents(property_id);

-- =============================================
-- 5. TOURNAMENTS
-- =============================================

CREATE TABLE tournaments (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    name                VARCHAR(300) NOT NULL,
    description         TEXT,
    slug                VARCHAR(300) UNIQUE,

    -- Game
    game_type           VARCHAR(30) NOT NULL
                        CHECK (game_type IN ('chess','quiz','strategy_hive','strategy_santorini','card_strategy')),
    game_config         JSONB NOT NULL DEFAULT '{}',
    -- e.g. {"time_control":"5+0","quiz_category":"general","difficulty":"hard"}

    -- Prize
    property_id         UUID REFERENCES properties(id),
    prize_description   TEXT,
    prize_worth         DECIMAL(14,2),

    -- Entry
    entry_fee           DECIMAL(10,2) NOT NULL,
    max_participants    INT NOT NULL,
    min_participants    INT NOT NULL DEFAULT 10,
    current_participants INT DEFAULT 0,

    -- Schedule
    registration_start  TIMESTAMPTZ NOT NULL,
    registration_end    TIMESTAMPTZ NOT NULL,
    start_date          TIMESTAMPTZ NOT NULL,
    end_date            TIMESTAMPTZ NOT NULL,

    -- Structure
    tournament_type     VARCHAR(20) DEFAULT 'weekly'
                        CHECK (tournament_type IN ('daily','weekly','monthly','special','grand_finale')),
    round_structure     JSONB DEFAULT '[]',
    -- e.g. [{"round":1,"type":"swiss","games":5},{"round":2,"type":"elimination","top_n":16}]

    -- Status
    status              VARCHAR(20) DEFAULT 'draft'
                        CHECK (status IN ('draft','upcoming','registration_open','active','in_progress','completed','cancelled')),

    -- Revenue tracking
    total_fees_collected DECIMAL(14,2) DEFAULT 0,

    created_by          UUID REFERENCES admin_users(id),
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    updated_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_tourn_status ON tournaments(status);
CREATE INDEX idx_tourn_game ON tournaments(game_type);
CREATE INDEX idx_tourn_start ON tournaments(start_date);
CREATE INDEX idx_tourn_property ON tournaments(property_id);

CREATE TABLE tournament_entries (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tournament_id       UUID NOT NULL REFERENCES tournaments(id),
    user_id             UUID NOT NULL REFERENCES users(id),

    transaction_id      UUID REFERENCES transactions(id),  -- Entry fee payment

    status              VARCHAR(20) DEFAULT 'registered'
                        CHECK (status IN ('registered','active','eliminated','disqualified','winner','runner_up')),

    -- Performance
    score               INT DEFAULT 0,
    rank                INT,
    games_played        INT DEFAULT 0,
    games_won           INT DEFAULT 0,
    games_drawn         INT DEFAULT 0,
    games_lost          INT DEFAULT 0,
    current_round       INT DEFAULT 1,

    joined_at           TIMESTAMPTZ DEFAULT NOW(),
    eliminated_at       TIMESTAMPTZ
);

CREATE UNIQUE INDEX idx_entry_unique ON tournament_entries(tournament_id, user_id);
CREATE INDEX idx_entry_tournament ON tournament_entries(tournament_id);
CREATE INDEX idx_entry_user ON tournament_entries(user_id);
CREATE INDEX idx_entry_score ON tournament_entries(tournament_id, score DESC);

-- =============================================
-- 6. LEADERBOARD (materialized for perf)
-- =============================================

CREATE TABLE leaderboards (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tournament_id   UUID NOT NULL REFERENCES tournaments(id),
    user_id         UUID NOT NULL REFERENCES users(id),

    rank            INT NOT NULL,
    score           INT NOT NULL,
    games_played    INT DEFAULT 0,
    games_won       INT DEFAULT 0,
    win_streak      INT DEFAULT 0,
    best_streak     INT DEFAULT 0,
    avg_time_per_move DECIMAL(8,2),   -- seconds

    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_lb_tourn_user ON leaderboards(tournament_id, user_id);
CREATE INDEX idx_lb_tourn_rank ON leaderboards(tournament_id, rank);

-- =============================================
-- 7. PLAYER LIVES
-- =============================================

CREATE TABLE player_lives (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID UNIQUE NOT NULL REFERENCES users(id),

    lives_remaining     INT DEFAULT 3 CHECK (lives_remaining >= 0 AND lives_remaining <= 4),
    max_lives           INT DEFAULT 3,

    -- Weekly tracking
    week_start_date     DATE NOT NULL,
    lives_lost_this_week INT DEFAULT 0,
    extra_lives_earned  INT DEFAULT 0,  -- From win streaks (max 1/week)

    -- Streak tracking
    current_win_streak  INT DEFAULT 0,
    streak_for_extra_life INT DEFAULT 3,  -- Wins needed for bonus life

    last_life_lost_at   TIMESTAMPTZ,
    last_reset_at       TIMESTAMPTZ DEFAULT NOW(),

    updated_at          TIMESTAMPTZ DEFAULT NOW()
);

-- Weekly reset function (cron job every Sunday 00:00 IST)
-- Resets lives_remaining=3, lives_lost_this_week=0, extra_lives_earned=0

-- =============================================
-- 8. GAME SESSIONS
-- =============================================

CREATE TABLE game_sessions (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tournament_id       UUID NOT NULL REFERENCES tournaments(id),
    round_number        INT DEFAULT 1,

    game_type           VARCHAR(30) NOT NULL,

    -- Players
    player1_id          UUID NOT NULL REFERENCES users(id),
    player2_id          UUID REFERENCES users(id),  -- NULL for quiz (solo)

    -- Result
    status              VARCHAR(20) DEFAULT 'waiting'
                        CHECK (status IN ('waiting','matched','active','paused','completed','abandoned','draw')),
    winner_id           UUID REFERENCES users(id),
    result_type         VARCHAR(20)
                        CHECK (result_type IN ('win','draw','timeout','forfeit','disconnect','disqualified')),

    -- Scores
    player1_score       INT DEFAULT 0,
    player2_score       INT DEFAULT 0,

    -- Game State (JSONB for flexibility)
    game_state          JSONB DEFAULT '{}',
    -- Chess: {"fen":"...","pgn":"..."}
    -- Quiz:  {"questions_answered":5,"correct":4}
    -- Hive:  {"board":{...},"pieces":{...}}

    -- Timing
    time_control        JSONB,  -- {"initial":300,"increment":5} (seconds)
    player1_time_left   INT,    -- milliseconds
    player2_time_left   INT,

    -- Anti-cheat
    cheat_score         DECIMAL(5,2) DEFAULT 0,  -- 0-100, higher = more suspicious
    flagged             BOOLEAN DEFAULT FALSE,

    started_at          TIMESTAMPTZ,
    ended_at            TIMESTAMPTZ,
    duration_seconds    INT,

    created_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_gs_tournament ON game_sessions(tournament_id);
CREATE INDEX idx_gs_player1 ON game_sessions(player1_id);
CREATE INDEX idx_gs_player2 ON game_sessions(player2_id);
CREATE INDEX idx_gs_status ON game_sessions(status);
CREATE INDEX idx_gs_flagged ON game_sessions(flagged) WHERE flagged = TRUE;

-- =============================================
-- 9. GAME MOVES (for replay + anti-cheat)
-- =============================================

CREATE TABLE game_moves (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id      UUID NOT NULL REFERENCES game_sessions(id) ON DELETE CASCADE,
    user_id         UUID NOT NULL REFERENCES users(id),

    move_number     INT NOT NULL,
    move_data       JSONB NOT NULL,
    -- Chess: {"from":"e2","to":"e4","piece":"pawn","notation":"e4"}
    -- Quiz:  {"question_id":"q123","answer":"B","correct":true}
    -- Hive:  {"piece":"queen","from":[0,0],"to":[1,1]}

    time_taken_ms   INT NOT NULL,       -- Time to make this move
    clock_remaining INT,                -- Clock time after move (ms)

    -- Anti-cheat metadata
    tab_switches    INT DEFAULT 0,      -- Browser tab switches detected
    focus_lost      BOOLEAN DEFAULT FALSE,
    client_metadata JSONB DEFAULT '{}', -- Screen resolution, input device, etc.

    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_gm_session ON game_moves(session_id, move_number);
CREATE INDEX idx_gm_user ON game_moves(user_id);

-- =============================================
-- 10. FRAUD DETECTION
-- =============================================

CREATE TABLE fraud_flags (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id),
    session_id      UUID REFERENCES game_sessions(id),

    flag_type       VARCHAR(30) NOT NULL
                    CHECK (flag_type IN (
                        'bot_suspect','speed_anomaly','pattern_match',
                        'collusion','multi_account','ip_overlap',
                        'rating_manipulation','tab_switching','engine_use'
                    )),
    severity        VARCHAR(10) NOT NULL
                    CHECK (severity IN ('low','medium','high','critical')),

    confidence      DECIMAL(5,2),       -- AI confidence score (0-100)
    details         JSONB NOT NULL,     -- Evidence data

    status          VARCHAR(20) DEFAULT 'open'
                    CHECK (status IN ('open','investigating','confirmed','dismissed','appealed')),

    reviewed_by     UUID REFERENCES admin_users(id),
    reviewed_at     TIMESTAMPTZ,
    resolution      TEXT,
    action_taken    VARCHAR(30)
                    CHECK (action_taken IN ('none','warning','temp_ban','permanent_ban','game_voided')),

    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_fraud_user ON fraud_flags(user_id);
CREATE INDEX idx_fraud_status ON fraud_flags(status);
CREATE INDEX idx_fraud_severity ON fraud_flags(severity);

-- =============================================
-- 11. ADMIN USERS
-- =============================================

CREATE TABLE admin_users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            VARCHAR(200) NOT NULL,
    email           VARCHAR(255) UNIQUE NOT NULL,
    password_hash   VARCHAR(255) NOT NULL,
    phone           VARCHAR(15),

    role            VARCHAR(20) NOT NULL
                    CHECK (role IN ('super_admin','admin','moderator','support','kyc_reviewer')),
    permissions     JSONB DEFAULT '[]',
    -- ["manage_users","verify_kyc","manage_tournaments","manage_properties","view_analytics","manage_fraud"]

    is_active       BOOLEAN DEFAULT TRUE,
    last_login_at   TIMESTAMPTZ,

    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- 12. AUDIT LOG
-- =============================================

CREATE TABLE audit_log (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    admin_id        UUID REFERENCES admin_users(id),
    user_id         UUID REFERENCES users(id),  -- Affected user

    action          VARCHAR(50) NOT NULL,
    -- e.g. 'kyc_approved','user_banned','tournament_created','property_verified','prize_awarded'

    entity_type     VARCHAR(30),
    entity_id       UUID,

    details         JSONB DEFAULT '{}',
    ip_address      INET,
    user_agent      TEXT,

    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_audit_admin ON audit_log(admin_id);
CREATE INDEX idx_audit_action ON audit_log(action);
CREATE INDEX idx_audit_created ON audit_log(created_at DESC);

-- =============================================
-- 13. NOTIFICATIONS
-- =============================================

CREATE TABLE notifications (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id),

    type            VARCHAR(30) NOT NULL,
    -- 'tournament_start','game_matched','life_lost','prize_won','kyc_status','deposit_success'

    title           VARCHAR(200) NOT NULL,
    body            TEXT NOT NULL,
    data            JSONB DEFAULT '{}',    -- Deep-link data

    is_read         BOOLEAN DEFAULT FALSE,
    read_at         TIMESTAMPTZ,

    channel         VARCHAR(20) DEFAULT 'in_app'
                    CHECK (channel IN ('in_app','push','sms','email')),

    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_notif_user ON notifications(user_id, is_read, created_at DESC);

-- =============================================
-- 14. BLOCKED STATES (Geo-restriction)
-- =============================================

CREATE TABLE blocked_states (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    state_name      VARCHAR(50) UNIQUE NOT NULL,
    state_code      VARCHAR(5) UNIQUE NOT NULL,
    reason          TEXT,
    blocked_since   DATE NOT NULL,
    is_active       BOOLEAN DEFAULT TRUE
);

-- Pre-populate with restricted states
INSERT INTO blocked_states (state_name, state_code, reason, blocked_since) VALUES
('Telangana', 'TG', 'Telangana Gaming Act 2017 - bans all online gaming for stakes', '2017-01-01'),
('Andhra Pradesh', 'AP', 'AP Gaming Act amendment 2020 - bans online gaming', '2020-09-01'),
('Tamil Nadu', 'TN', 'TN Online Gaming Regulation Act 2025 - restricts skill gaming', '2025-01-01'),
('Meghalaya', 'ML', 'Meghalaya Regulation of Gaming Act 2021', '2021-01-01'),
('Nagaland', 'NL', 'Nagaland Prohibition of Gambling and Promotion and Regulation of Online Games of Skill Act', '2016-01-01');
-- Note: Nagaland requires a license, not an outright ban — review before blocking

-- =============================================
-- 15. GLOBAL LEADERBOARD (Redis-backed, synced daily)
-- =============================================

CREATE TABLE global_rankings (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID UNIQUE NOT NULL REFERENCES users(id),
    game_type       VARCHAR(30) NOT NULL,

    elo_rating      INT DEFAULT 1000,
    rank            INT,
    tier            VARCHAR(20) DEFAULT 'bronze'
                    CHECK (tier IN ('bronze','silver','gold','platinum','diamond','master','grandmaster')),

    total_games     INT DEFAULT 0,
    total_wins      INT DEFAULT 0,
    total_draws     INT DEFAULT 0,

    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_global_user_game ON global_rankings(user_id, game_type);
CREATE INDEX idx_global_rank ON global_rankings(game_type, rank);
```

---

## 4. API Structure

### 4.1 API Design Principles

- RESTful for CRUD operations
- WebSocket for real-time game state
- JWT (access + refresh tokens) for auth
- Rate limiting on all endpoints
- Request validation via DTOs
- Consistent error format: `{ error: string, code: string, details?: object }`

### 4.2 API Modules & Endpoints

#### AUTH MODULE — `/api/v1/auth`

```
POST   /register              Register new user (phone + OTP)
POST   /login                 Login (email/phone + password)
POST   /login/otp             Login via OTP
POST   /otp/send              Send OTP to phone
POST   /otp/verify            Verify OTP
POST   /refresh               Refresh access token
POST   /logout                Invalidate refresh token
POST   /password/reset        Request password reset
POST   /password/change       Change password (authenticated)
```

#### USERS MODULE — `/api/v1/users`

```
GET    /me                    Get current user profile
PUT    /me                    Update profile
PUT    /me/avatar             Upload avatar
GET    /me/stats              Get game statistics
GET    /me/notifications      Get notifications (paginated)
PUT    /me/notifications/:id/read   Mark notification read
GET    /:id/profile           Get public profile of any user
```

#### KYC MODULE — `/api/v1/kyc`

```
GET    /status                Get KYC verification status
POST   /documents             Upload KYC document
GET    /documents             List uploaded documents
DELETE /documents/:id         Remove pending document
POST   /verify/aadhaar        Trigger Aadhaar eKYC (Signzy)
POST   /verify/pan            Trigger PAN verification
```

#### WALLET MODULE — `/api/v1/wallet`

```
GET    /balance               Get wallet balance
GET    /transactions          Get transaction history (paginated + filtered)
GET    /transactions/:id      Get transaction details
POST   /deposit               Initiate deposit (returns Razorpay order)
POST   /deposit/verify        Verify deposit (Razorpay callback)
POST   /withdraw              Initiate withdrawal
GET    /withdraw/status/:id   Check withdrawal status
```

#### PROPERTIES MODULE — `/api/v1/properties`

```
GET    /                      List active properties (public, paginated)
GET    /:id                   Get property details (public)
GET    /:id/gallery           Get property photos
POST   /                      List new property (admin only)
PUT    /:id                   Update property (admin only)
POST   /:id/documents         Upload property document (admin)
PUT    /:id/verify            Verify property (admin)
PUT    /:id/reject            Reject property (admin)
```

#### TOURNAMENTS MODULE — `/api/v1/tournaments`

```
GET    /                      List tournaments (filtered by status, game_type)
GET    /upcoming              Get upcoming tournaments
GET    /active                Get active tournaments
GET    /:id                   Get tournament details
GET    /:id/leaderboard       Get tournament leaderboard (paginated)
GET    /:id/rounds            Get round structure & results
GET    /:id/my-entry          Get current user's entry & standing
POST   /:id/register          Register for tournament (deducts entry fee)
DELETE /:id/register          Withdraw from tournament (before start only)
GET    /history               Get user's tournament history
```

#### GAMES MODULE — `/api/v1/games`

```
GET    /active                Get user's active game session
GET    /:sessionId            Get game session details
GET    /:sessionId/moves      Get move history
GET    /:sessionId/replay     Get game replay data
POST   /:sessionId/resign     Resign from game
POST   /:sessionId/draw       Offer/accept draw
```

#### LIVES MODULE — `/api/v1/lives`

```
GET    /                      Get current lives status
GET    /history               Get lives history (losses this week)
```

#### LEADERBOARD MODULE — `/api/v1/leaderboard`

```
GET    /global                Global rankings (by game_type)
GET    /global/me             My global rank
GET    /weekly                Weekly leaderboard
```

### 4.3 WebSocket Events

```
NAMESPACE: /game

── Client → Server ──────────────────────────────
game:join          { sessionId }                 Join a game room
game:move          { sessionId, move }           Make a move
game:resign        { sessionId }                 Resign
game:draw:offer    { sessionId }                 Offer draw
game:draw:accept   { sessionId }                 Accept draw
game:draw:decline  { sessionId }                 Decline draw
game:heartbeat     { sessionId, timestamp }      Keep-alive

── Server → Client ──────────────────────────────
game:state         { fullGameState }             Full game state sync
game:move:made     { move, player, timestamp }   Opponent's move
game:clock:update  { p1Time, p2Time }            Clock sync (every 1s)
game:result        { winner, resultType, scores} Game ended
game:draw:offered  { by }                        Draw offered
game:error         { code, message }             Error in game
game:matched       { sessionId, opponent }       Matched with opponent
game:waiting       { queuePosition }             Waiting for match


NAMESPACE: /tournament

── Server → Client ──────────────────────────────
tournament:start        { tournamentId }         Tournament started
tournament:round:start  { round, matchups }      New round begins
tournament:round:end    { round, results }       Round ended
tournament:end          { results, winner }      Tournament completed
leaderboard:update      { top10 }                Live leaderboard change


NAMESPACE: /notifications

── Server → Client ──────────────────────────────
notification:new   { id, type, title, body }     New notification
wallet:update      { balance }                   Balance changed
lives:update       { remaining }                 Lives count changed
```

### 4.4 Webhook Endpoints (Internal)

```
POST   /webhooks/razorpay          Razorpay payment callback
POST   /webhooks/signzy            KYC verification callback
```

### 4.5 Admin API — `/api/v1/admin`

```
── Users ──
GET    /users                      List users (search, filter, paginate)
GET    /users/:id                  Get user details (full)
PUT    /users/:id/status           Update user status (suspend/ban)
GET    /users/:id/games            Get user game history
GET    /users/:id/transactions     Get user transaction history

── KYC ──
GET    /kyc/pending                List pending KYC reviews
PUT    /kyc/:id/approve            Approve KYC document
PUT    /kyc/:id/reject             Reject KYC document (with reason)

── Properties ──
GET    /properties                 List all properties (any status)
POST   /properties                 Create new property listing
PUT    /properties/:id             Update property
PUT    /properties/:id/verify      Verify property
PUT    /properties/:id/reject      Reject property
POST   /properties/:id/documents   Upload property document

── Tournaments ──
GET    /tournaments                List all tournaments
POST   /tournaments                Create tournament
PUT    /tournaments/:id            Update tournament
PUT    /tournaments/:id/cancel     Cancel tournament (with refunds)
PUT    /tournaments/:id/start      Manually start tournament
GET    /tournaments/:id/entries    List all entries

── Fraud ──
GET    /fraud/flags                List fraud flags (filtered)
PUT    /fraud/flags/:id            Review fraud flag
GET    /fraud/users/:id            Get user fraud report

── Finance ──
GET    /finance/summary            Revenue summary
GET    /finance/transactions       All transactions (filtered)
GET    /finance/withdrawals        Pending withdrawals
PUT    /finance/withdrawals/:id    Approve/reject withdrawal

── Analytics ──
GET    /analytics/overview         Dashboard stats
GET    /analytics/users            User growth metrics
GET    /analytics/revenue          Revenue metrics
GET    /analytics/games            Game engagement metrics
GET    /analytics/retention        Retention metrics

── Audit ──
GET    /audit/log                  Audit log (paginated)
```

---

## 5. Admin Dashboard Design

### 5.1 Dashboard Layout

```
┌─────────────────────────────────────────────────────────────────┐
│  SKILLWIN ADMIN                          🔔 Alerts   👤 Admin  │
├────────┬────────────────────────────────────────────────────────┤
│        │                                                        │
│ 📊 Dash│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ │
│ 👥 Users│  │Total Users│ │  Active  │ │ Revenue  │ │  Active  │ │
│ 🏠 Prop│  │  12,450  │ │Tournaments│ │ ₹24.5L  │ │  Games   │ │
│ 🏆 Tour│  │  ↑ 12%   │ │    8     │ │  ↑ 18%  │ │   342    │ │
│ 💰 Pay │  └──────────┘ └──────────┘ └──────────┘ └──────────┘ │
│ 🛡️ Fraud│                                                      │
│ 📋 KYC │  ┌──────────────────────┐ ┌────────────────────────┐ │
│ 📈 Anal│  │   Revenue Chart      │ │  User Growth Chart     │ │
│ 📝 Audit│  │   (Line - 30 days)   │ │  (Area - 30 days)      │ │
│        │  └──────────────────────┘ └────────────────────────┘ │
│        │                                                        │
│        │  ┌───────────────────────────────────────────────────┐ │
│        │  │ PENDING ACTIONS                                   │ │
│        │  │ ⚠️  5 KYC reviews pending                         │ │
│        │  │ ⚠️  2 Properties awaiting verification             │ │
│        │  │ 🚨 3 High-severity fraud flags                    │ │
│        │  │ 💸 8 Withdrawals pending approval                 │ │
│        │  └───────────────────────────────────────────────────┘ │
│        │                                                        │
└────────┴────────────────────────────────────────────────────────┘
```

### 5.2 Key Admin Screens

**1. User Management**
- Table: Name, Email, Phone, KYC Status, Wallet Balance, Games, Status, Actions
- Filters: KYC status, account status, registration date, state
- Detail view: Full profile, game history, transaction log, fraud score

**2. Property Verification**
- Pipeline view: Draft → Pending Review → Verified → Active → In Tournament → Awarded
- Document viewer with side-by-side comparison
- Verify/Reject buttons with mandatory notes
- Photo gallery with zoom

**3. Tournament Management**
- Calendar view of upcoming tournaments
- Create wizard: Select game → Set rules → Attach property → Set fee → Schedule
- Live dashboard during active tournaments (real-time scores)
- Participant list with performance metrics

**4. Fraud Detection Panel**
- Severity-sorted flag list (critical first)
- User comparison tool (detect collusion between 2 users)
- Game replay viewer (move-by-move playback)
- Behavioral pattern charts (move time distributions, accuracy over time)

**5. Financial Dashboard**
- Revenue breakdown (entry fees, service fees)
- GST liability tracker
- TDS deduction log
- Withdrawal queue with bank verification status
- Reconciliation tools

---

## 6. User Flows

### 6.1 Registration & Onboarding

```
User opens app
    │
    ├── Enter phone number
    ├── Receive OTP (MSG91)
    ├── Verify OTP
    ├── Create password
    ├── Set username + display name
    ├── Date of birth (18+ check)
    │
    ├── GEO CHECK: Detect state via IP/GPS
    │   ├── Blocked state? → Show "Not available in your state" message
    │   └── Allowed? → Continue
    │
    ├── KYC Prompt (can skip initially)
    │   ├── Upload Aadhaar (front + back)
    │   ├── Upload PAN card
    │   ├── Upload Voter ID
    │   └── Liveness check (selfie)
    │
    ├── Wallet setup (₹0 balance)
    ├── Tutorial / onboarding tour
    └── Dashboard (home screen)
```

### 6.2 Joining a Tournament

```
User browses tournaments
    │
    ├── Select tournament (sees: game type, prize property, entry fee, dates)
    ├── View property details + photos
    │
    ├── PRE-CHECKS:
    │   ├── KYC verified? → Required for tournaments > ₹500 entry
    │   ├── Age 18+? → Required
    │   ├── State allowed? → Must not be in blocked state
    │   ├── Sufficient wallet balance? → Prompt deposit if not
    │   └── Lives remaining > 0? → Required
    │
    ├── Confirm entry → Deduct entry fee from wallet
    ├── Entry confirmed → Show "Registered" badge
    │
    ├── WAIT for tournament start date
    │
    ├── Tournament starts → Notification sent
    ├── Matchmaking begins (based on ELO)
    │
    ├── GAME LOOP:
    │   ├── Matched with opponent
    │   ├── Play game (real-time via WebSocket)
    │   ├── Win → Score +3, life retained
    │   ├── Draw → Score +1, life retained
    │   ├── Lose → Score +0, lose 1 life
    │   │   └── 0 lives? → Eliminated for this week
    │   └── Next round begins
    │
    ├── Tournament ends → Final leaderboard
    ├── Winner announced
    │   ├── Winner → Property transfer process begins
    │   ├── Runner-up → Badge + certificate
    │   └── Others → "Better luck next tournament"
    │
    └── Property transfer (offline legal process, facilitated by platform)
```

### 6.3 Property Listing (Admin/Owner Flow)

```
Property owner contacts SkillWin
    │
    ├── Admin creates property listing
    │   ├── Enter property details (address, area, specs)
    │   ├── Upload photos (min 5)
    │   ├── Upload documents:
    │   │   ├── Sale deed / Registry (mandatory)
    │   │   ├── Electricity bill (mandatory)
    │   │   ├── House tax receipt (mandatory)
    │   │   ├── Owner's Aadhaar (mandatory)
    │   │   ├── Owner's Voter ID (mandatory)
    │   │   └── Owner's PAN (mandatory)
    │   │
    │   ├── Set internal price (actual value)
    │   ├── Set prize worth (public value with margin)
    │   └── Set service fee %
    │
    ├── Document verification (by KYC reviewer)
    │   ├── Verify each document authenticity
    │   ├── Cross-check owner identity
    │   ├── Verify property ownership via registry
    │   └── Mark as Verified or Rejected
    │
    ├── Property moves to "Verified" status
    ├── Admin attaches property to a tournament
    ├── Tournament goes live → Property visible to users
    │
    └── Post-tournament: Property awarded to winner
        ├── Legal team coordinates transfer
        ├── Stamp duty & registration handled
        └── Property marked as "Awarded"
```

### 6.4 Wallet Operations

```
DEPOSIT:
    User → Wallet → "Add Money"
    → Enter amount (min ₹100, max ₹50,000)
    → Razorpay checkout (UPI/Card/NetBanking)
    → Payment success → Razorpay webhook
    → Server verifies signature → Credit wallet
    → Transaction logged → Balance updated

WITHDRAWAL:
    User → Wallet → "Withdraw"
    → Enter amount (min ₹200)
    → PRE-CHECKS:
        ├── KYC verified? (mandatory for withdrawal)
        ├── Bank account linked?
        ├── No pending fraud flags?
        └── Min balance check
    → Withdrawal request created (status: pending)
    → Admin reviews → Approve/Reject
    → If approved → Process via Razorpay Route / bank transfer
    → TDS deducted if applicable (30% on net winnings)
    → Amount credited to bank account
```

---

## 7. Security & Compliance

### 7.1 Indian Legal Compliance

#### Public Gambling Act 1867 — Skill Exemption

The Act under **Section 12** exempts "games of mere skill" from the definition of gambling. Key Supreme Court precedents:

- **State of Andhra Pradesh v. K. Satyanarayana (1968)**: The Supreme Court ruled that Rummy is a game of skill, establishing the precedent that skill-based games are not gambling.
- **Dr. K.R. Lakshmanan v. State of Tamil Nadu (1996)**: Horse racing was upheld as a game of skill. The court established the **"predominance test"** — if skill predominates over chance, it's a game of skill.
- **Varun Gumber v. Union Territory of Chandigarh (2017)**: Fantasy sports (Dream11 model) upheld as skill-based.

**SkillWin Compliance:**
- All games are 100% deterministic (no RNG)
- Chess = recognized game of skill worldwide
- Quiz = knowledge-based, no randomness
- Strategy games = deterministic board games
- Card strategy = no shuffling/dealing randomness

#### State-Wise Restrictions

| State | Status | Action Required |
|-------|--------|-----------------|
| **Telangana** | Banned (Gaming Act 2017) | Block users from this state |
| **Andhra Pradesh** | Banned (AP Gaming Amendment 2020) | Block users |
| **Assam** | Restricted (Assam Game & Betting Act) | Block or seek license |
| **Odisha** | Ambiguous | Monitor and legal review |
| **Tamil Nadu** | Regulated (2025 Act) | May require state-specific license |
| **Meghalaya** | Restricted | Block users |
| **Nagaland** | License required | Obtain license or block |
| **All other states** | Permitted | Operate freely |

**Implementation:** IP-based + GPS-based geofencing. Users must declare their state during registration. Block account creation and participation from restricted states.

#### GST Compliance

Per the **50th GST Council Meeting (July 2023)**:
- **28% GST** levied on the **full face value** of bets/entry fees (not just GGR)
- This applies to online gaming platforms
- GST registration is mandatory
- Monthly returns (GSTR-1, GSTR-3B) required
- **Impact:** If entry fee = ₹999, GST = ₹279.72 → Platform collects ₹999 inclusive of GST

#### TDS on Winnings

Per **Section 194BA** (effective April 1, 2023):
- **30% TDS** on **net winnings** from online games
- Net winnings = Total withdrawals + closing balance − Total deposits − Opening balance
- TDS deducted at the time of **withdrawal** (not at time of winning)
- Threshold: TDS applicable on net winnings exceeding **₹100** in a financial year
- Platform must issue **Form 26QC** to winners
- File TDS returns quarterly

#### Property Prize Transfer

- Property transfer requires **registered Sale Deed** under Registration Act 1908
- **Stamp Duty** payable by the recipient (varies by state, typically 5-7%)
- Winner must pay applicable **Capital Gains Tax** if they sell the property
- Platform should facilitate transfer but the legal transfer is between property owner and winner
- Consider using a **Power of Attorney** arrangement during tournament period
- **Legal escrow** recommended — property kept in trust until tournament concludes

### 7.2 Platform Legal Requirements

```
MANDATORY DOCUMENTS ON PLATFORM:
├── Terms & Conditions
│   ├── "Game of Skill" declaration
│   ├── Tournament rules and fair play policy
│   ├── Refund policy
│   ├── Liability limitation
│   └── Dispute resolution (arbitration clause)
│
├── Privacy Policy (DPDP Act 2023 compliant)
│   ├── Data collection disclosure
│   ├── Data processing purposes
│   ├── Third-party sharing
│   ├── User rights (access, erasure, portability)
│   └── Data retention policy
│
├── Responsible Gaming Policy
│   ├── Self-exclusion option
│   ├── Spending limits
│   ├── Session time reminders
│   └── Help resources
│
├── Skill Declaration
│   ├── Mathematical proof that games are skill-based
│   ├── No RNG attestation
│   └── Game rules transparency
│
└── KYC / AML Policy
    ├── Identity verification process
    ├── Anti-money laundering measures
    └── Suspicious transaction reporting
```

### 7.3 Security Measures

#### Data Security

```
ENCRYPTION:
├── At Rest: AES-256 for all PII (Aadhaar, PAN, bank details)
├── In Transit: TLS 1.3 for all API communication
├── Database: RDS encryption enabled
├── S3: Server-side encryption (SSE-S3)
└── KYC docs: Separate encrypted S3 bucket with restricted access

ACCESS CONTROL:
├── RBAC (Role-Based Access Control) for admin panel
├── Principle of Least Privilege for AWS IAM
├── API keys rotated every 90 days
├── Admin actions require 2FA
└── Sensitive operations require re-authentication

INFRASTRUCTURE:
├── VPC with private subnets for DB/cache
├── Security groups (whitelist-only)
├── WAF rules (OWASP top 10 protection)
├── DDoS protection via Cloudflare
├── Rate limiting (per-user, per-IP)
└── Penetration testing (quarterly)
```

#### Anti-Cheat System

```
DETECTION LAYERS:

1. MOVE-TIME ANALYSIS
   ├── Track time per move (milliseconds)
   ├── Flag if consistently < 500ms (bot-like speed)
   ├── Compare against human move-time distributions
   └── Flag statistical outliers (z-score > 3)

2. ENGINE DETECTION (Chess)
   ├── Compare moves against top engine moves (Stockfish)
   ├── Calculate "engine correlation" percentage
   ├── Flag if > 90% correlation over 10+ games
   └── Cross-reference with move time (fast + perfect = bot)

3. BEHAVIORAL ANALYSIS
   ├── Track tab switches / focus loss (browser visibility API)
   ├── Mouse movement patterns (no movement = bot)
   ├── Keyboard vs mouse input consistency
   └── Session fingerprinting (canvas, WebGL)

4. COLLUSION DETECTION
   ├── Track users who frequently play each other
   ├── Flag if one consistently loses to specific opponent
   ├── IP overlap analysis between players
   └── Device fingerprint matching

5. MULTI-ACCOUNT DETECTION
   ├── Device fingerprint matching
   ├── IP address correlation
   ├── KYC document hash matching
   ├── Phone number carrier analysis
   └── Behavioral similarity scoring

RESPONSE ACTIONS:
├── Low confidence  → Flag for manual review
├── Medium          → Warning issued, games under review
├── High            → Temporary suspension + investigation
└── Confirmed cheat → Permanent ban, void results, forfeit wallet
```

#### Rate Limiting

```
AUTH endpoints:     10 req/min per IP
API endpoints:      100 req/min per user
Game moves:         2 req/sec per user (prevents spam)
Deposit:            5 req/hour per user
Withdrawal:         3 req/day per user
File upload:        10 req/hour per user
Admin API:          200 req/min per admin
```

### 7.4 Compliance Checklist

```
PRE-LAUNCH:
☐ Register company (Private Limited recommended)
☐ Obtain GST registration
☐ Register with MeitY (Self-Regulatory Body under IT Act)
☐ Appoint Data Protection Officer (DPDP Act 2023)
☐ Legal opinion on "game of skill" classification
☐ Draft and publish Terms & Conditions
☐ Draft and publish Privacy Policy
☐ Draft and publish Responsible Gaming Policy
☐ Implement state-wise geofencing
☐ Implement KYC/AML system
☐ Implement TDS deduction system
☐ Setup GST collection and filing
☐ Escrow account for prize properties
☐ Security audit (VAPT - Vulnerability Assessment & Penetration Testing)
☐ Age verification (18+)
☐ Implement self-exclusion feature
☐ PCI DSS compliance via Razorpay (offloaded)

POST-LAUNCH:
☐ File GST returns (monthly)
☐ File TDS returns (quarterly)
☐ Annual financial audit
☐ Quarterly security audit
☐ Monitor state-level regulatory changes
☐ Maintain game logs for dispute resolution (retain 3 years)
☐ Respond to user data requests within 72 hours (DPDP)
☐ Report suspicious transactions to FIU-IND (AML)
```

---

## 8. MVP Development Plan

### Phase 0: Foundation (Weeks 1-2)

```
TASKS:
☐ Project setup (monorepo with Turborepo)
    ├── /apps/web          (Next.js)
    ├── /apps/mobile       (Flutter)
    ├── /apps/admin        (Next.js)
    ├── /packages/api      (NestJS)
    ├── /packages/db       (Prisma schema)
    ├── /packages/shared   (types, utils)
    └── /packages/game-engine (game logic)
☐ PostgreSQL schema + migrations
☐ Redis setup
☐ AWS infrastructure (Terraform/CDK)
    ├── VPC, subnets, security groups
    ├── RDS, ElastiCache
    ├── S3 buckets (photos, docs, uploads)
    ├── ECS cluster
    └── ALB + Route53
☐ CI/CD pipeline (GitHub Actions)
☐ Environment configs (dev, staging, prod)
☐ Coding standards (ESLint, Prettier, Husky)
```

### Phase 1: Auth & User System (Weeks 3-4)

```
TASKS:
☐ User registration (phone + OTP)
☐ Login (password + OTP)
☐ JWT auth (access + refresh tokens)
☐ User profile (CRUD)
☐ KYC upload flow
    ├── Aadhaar upload + eKYC (Signzy)
    ├── PAN upload + verification
    └── Voter ID upload
☐ Geofencing (state detection + blocking)
☐ Admin: User list + detail view
☐ Admin: KYC review queue

DELIVERABLE: Users can register, login, complete KYC
```

### Phase 2: Wallet & Payments (Weeks 5-6)

```
TASKS:
☐ Wallet system (create on registration)
☐ Deposit flow (Razorpay integration)
    ├── UPI
    ├── Debit/Credit card
    └── Net banking
☐ Withdrawal flow
    ├── Bank account linking
    ├── Withdrawal request
    └── Admin approval queue
☐ Transaction history
☐ TDS calculation engine
☐ GST tracking
☐ Admin: Financial dashboard
☐ Admin: Withdrawal approvals

DELIVERABLE: Users can add/withdraw money, full transaction history
```

### Phase 3: Game Engine — Chess (Weeks 7-10)

```
TASKS:
☐ Chess engine (server-side, deterministic)
    ├── chess.js for move validation
    ├── Server-authoritative game state
    ├── Move validation (reject illegal moves)
    └── Time control (countdown clock)
☐ WebSocket game server (Socket.io)
    ├── Room management
    ├── Real-time move broadcast
    ├── Clock synchronization
    ├── Reconnection handling
    └── Disconnection timeout (30 sec grace)
☐ Matchmaking system
    ├── ELO-based matching (±200 rating)
    ├── Queue system (BullMQ)
    └── Match timeout (60 sec max wait)
☐ Chess UI (Web)
    ├── Interactive board (react-chessboard)
    ├── Move animations
    ├── Clock display
    ├── Move history panel
    └── Resign/Draw buttons
☐ Anti-cheat baseline
    ├── Move time tracking
    ├── Tab switch detection
    └── Basic engine correlation check
☐ Game replay viewer

DELIVERABLE: Play chess in real-time against matched opponents
```

### Phase 4: Life System & Tournament MVP (Weeks 11-13)

```
TASKS:
☐ Life system
    ├── 3 lives per user per week
    ├── Life deduction on loss
    ├── Elimination at 0 lives
    ├── Sunday 00:00 IST reset (cron job)
    └── Win streak bonus (3 wins = +1 life, max 1/week)
☐ Tournament system
    ├── Tournament creation (admin)
    ├── Registration + entry fee deduction
    ├── Swiss-system rounds
    ├── Live leaderboard (Redis sorted sets)
    ├── Round advancement logic
    ├── Winner determination
    └── Prize notification
☐ Leaderboard UI
☐ Tournament detail page
☐ Admin: Tournament management CRUD

DELIVERABLE: Complete tournament lifecycle with chess
```

### Phase 5: Property System (Weeks 14-16)

```
TASKS:
☐ Property listing (admin flow)
    ├── Property details form
    ├── Photo upload (multi-file, S3)
    ├── Document upload (6 document types)
    ├── Pricing (internal vs prize worth)
    └── Auto gaj conversion
☐ Property verification (admin)
    ├── Document review interface
    ├── Verify/Reject with notes
    └── Audit trail
☐ Property display (user-facing)
    ├── Property card (photo, area, rooms, prize worth)
    ├── Property detail page (gallery, specs, docs summary)
    └── "Win This Property" CTA → links to tournament
☐ Property → Tournament linking
☐ Prize award flow
    ├── Winner notification
    ├── Legal process initiation
    └── Property status update to "Awarded"
☐ Admin: Property dashboard

DELIVERABLE: Properties listed, verified, and linked to tournaments as prizes
```

### Phase 6: Quiz Game (Weeks 17-18)

```
TASKS:
☐ Quiz engine
    ├── Question bank system (categories, difficulty levels)
    ├── Timed questions (15-30 sec per question)
    ├── Scoring: speed + accuracy
    ├── No repeat questions per user per tournament
    └── Server-side answer validation
☐ Quiz UI
    ├── Question display with countdown
    ├── Multiple choice (4 options)
    ├── Score display
    └── Post-quiz review
☐ Admin: Question bank management
    ├── Add/Edit/Delete questions
    ├── Category and difficulty tagging
    ├── Bulk import (CSV)
    └── Question approval workflow

DELIVERABLE: Quiz game playable in tournaments
```

### Phase 7: Polish, Security & Launch (Weeks 19-22)

```
TASKS:
☐ Fraud detection system
    ├── Automated flag generation
    ├── Admin review workflow
    └── Appeal process
☐ Notification system
    ├── In-app notifications
    ├── Push notifications (FCM)
    ├── Email notifications (SES)
    └── SMS for critical alerts
☐ Responsible gaming features
    ├── Self-exclusion option
    ├── Spending limits
    └── Session time reminders (2-hour alert)
☐ Legal pages
    ├── Terms & Conditions
    ├── Privacy Policy
    ├── Skill Declaration
    └── Responsible Gaming Policy
☐ Security hardening
    ├── VAPT audit
    ├── Rate limiting tuning
    ├── WAF rules
    └── Penetration testing
☐ Performance optimization
    ├── DB query optimization (EXPLAIN ANALYZE)
    ├── Redis caching strategy
    ├── CDN configuration
    └── Load testing (k6 / Artillery)
☐ Flutter mobile app (MVP)
    ├── Auth + KYC
    ├── Wallet
    ├── Tournament browsing
    ├── Chess game (WebSocket)
    └── Profile + notifications

DELIVERABLE: Production-ready platform
```

### Phase 8: Post-MVP (Months 6-9)

```
FUTURE FEATURES:
☐ Strategy games (Hive, Santorini)
☐ Skill-based card game
☐ Referral system
☐ Achievements and badges
☐ Player profiles with game history
☐ Spectator mode for live games
☐ Social features (friends, chat)
☐ Advanced analytics for players
☐ Multi-language support (Hindi, regional)
☐ PWA for offline-capable mobile web
```

---

## 9. Project Structure

```
skillwin/
├── apps/
│   ├── web/                    # Next.js 14 (App Router)
│   │   ├── app/
│   │   │   ├── (auth)/         # Login, Register, KYC
│   │   │   ├── (main)/         # Dashboard, Tournaments, Properties
│   │   │   ├── game/           # Game UI (chess, quiz)
│   │   │   ├── wallet/         # Deposit, Withdraw, History
│   │   │   ├── profile/        # User profile
│   │   │   └── api/            # API routes (webhook handlers)
│   │   ├── components/         # Shared UI components
│   │   ├── hooks/              # Custom React hooks
│   │   ├── lib/                # Utilities, API client
│   │   └── stores/             # Zustand state stores
│   │
│   ├── admin/                  # Next.js Admin Dashboard
│   │   ├── app/
│   │   │   ├── dashboard/
│   │   │   ├── users/
│   │   │   ├── properties/
│   │   │   ├── tournaments/
│   │   │   ├── kyc/
│   │   │   ├── fraud/
│   │   │   ├── finance/
│   │   │   └── analytics/
│   │   └── components/
│   │
│   └── mobile/                 # Flutter App
│       ├── lib/
│       │   ├── screens/
│       │   ├── widgets/
│       │   ├── providers/      # Riverpod
│       │   ├── services/       # API, WebSocket
│       │   └── models/
│       ├── android/
│       └── ios/
│
├── packages/
│   ├── api/                    # NestJS Backend
│   │   ├── src/
│   │   │   ├── auth/           # Auth module
│   │   │   ├── users/          # Users module
│   │   │   ├── kyc/            # KYC module
│   │   │   ├── wallet/         # Wallet module
│   │   │   ├── properties/     # Properties module
│   │   │   ├── tournaments/    # Tournaments module
│   │   │   ├── games/          # Game sessions module
│   │   │   ├── leaderboard/    # Leaderboard module
│   │   │   ├── lives/          # Lives module
│   │   │   ├── notifications/  # Notifications module
│   │   │   ├── fraud/          # Anti-cheat module
│   │   │   ├── admin/          # Admin module
│   │   │   ├── payments/       # Razorpay integration
│   │   │   ├── common/         # Guards, interceptors, pipes
│   │   │   └── config/         # Configuration
│   │   └── test/
│   │
│   ├── game-engine/            # Pure game logic (no I/O)
│   │   ├── chess/
│   │   ├── quiz/
│   │   ├── strategy/
│   │   └── types/
│   │
│   ├── db/                     # Prisma
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   └── migrations/
│   │   └── seed/
│   │
│   └── shared/                 # Shared types & utilities
│       ├── types/
│       ├── constants/
│       └── utils/
│
├── infra/                      # Infrastructure as Code
│   ├── terraform/              # AWS resources
│   └── docker/                 # Dockerfiles
│
├── .github/
│   └── workflows/              # CI/CD pipelines
│
├── turbo.json                  # Turborepo config
├── package.json
└── README.md
```

---

## Summary

| Aspect | Decision |
|--------|----------|
| **Legal Model** | Tournament Participation Fee (not betting), pre-secured property prizes |
| **Frontend** | Next.js 14 (web) + Flutter (mobile) |
| **Backend** | NestJS (TypeScript) + Socket.io |
| **Database** | PostgreSQL 16 + Redis 7 |
| **Payments** | Razorpay (UPI, cards, net banking) |
| **KYC** | Signzy (Aadhaar eKYC + PAN + liveness) |
| **Hosting** | AWS ECS Fargate + RDS + ElastiCache |
| **MVP Timeline** | ~22 weeks (5.5 months) |
| **MVP Cost (infra)** | ~₹31,000/month |
| **Games at Launch** | Chess + Quiz |
| **Blocked States** | Telangana, AP, Assam, Meghalaya |
