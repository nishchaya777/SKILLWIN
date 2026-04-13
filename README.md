# SkillWin

Skill-based competitive gaming platform where players compete in pure-skill games (Chess, Quiz, Strategy) to win **real estate properties** as prizes. 100% legal in India — zero RNG, zero gambling.

## How It Works

1. Players register, complete KYC (Aadhaar eKYC via Signzy), and add funds via Razorpay
2. Join property-linked tournaments by paying entry fees (28% GST inclusive)
3. Compete in skill-based games (Chess with ELO matchmaking)
4. Tournament winner receives a **real property** (pre-secured via escrow)
5. 30% TDS auto-deducted on net winnings per Sec 194BA

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **API** | NestJS 10.4 + Fastify 5 |
| **Frontend** | Next.js 14 (App Router) + Tailwind CSS |
| **Database** | PostgreSQL 16 (Prisma ORM, 28 models) |
| **Cache** | Redis 7 (ioredis) |
| **Real-time** | Socket.io 4.7 + Redis adapter |
| **Payments** | Razorpay (UPI, cards, netbanking) |
| **KYC** | Signzy (Aadhaar eKYC) |
| **Storage** | AWS S3 / MinIO (local dev) |
| **Auth** | JWT RS256 (15m access, 30d refresh) |
| **Game Engine** | chess.js + react-chessboard |
| **State** | Zustand (6 stores) |
| **Animations** | Framer Motion |
| **Charts** | Recharts |
| **Monorepo** | pnpm workspaces + Turborepo |

## Project Structure

```
Property-App/
├── apps/
│   └── web/                      # Next.js 14 frontend (66 source files)
│       └── src/
│           ├── app/
│           │   ├── (auth)/       # Login, Register
│           │   ├── (main)/       # All user pages (15 routes)
│           │   │   ├── dashboard/
│           │   │   ├── play/           # Matchmaking + time control
│           │   │   ├── game/[id]/      # Chess board (react-chessboard)
│           │   │   ├── games/          # Game history
│           │   │   ├── tournaments/    # List, detail, my entries
│           │   │   ├── wallet/         # Razorpay deposit, withdraw, history
│           │   │   ├── properties/     # List + detail with gallery
│           │   │   ├── leaderboard/    # Global ELO rankings
│           │   │   ├── progression/    # XP, levels, achievements, badges
│           │   │   ├── profile/        # Stats, KYC upload, edit
│           │   │   ├── notifications/  # Real-time alerts
│           │   │   └── legal/          # Skill declaration, tax info
│           │   └── (admin)/      # Admin panel (6 pages)
│           │       ├── dashboard/      # KPIs, revenue charts
│           │       ├── users/          # Search, filter, ban/suspend
│           │       ├── kyc/            # Approve/reject queue
│           │       ├── finance/        # Revenue, withdrawals, GST/TDS
│           │       ├── tournaments/    # Create + manage
│           │       └── properties/     # View + manage
│           ├── components/
│           │   ├── layout/       # Sidebar, MobileTabs, NotificationBell, LivesDisplay
│           │   └── ui/           # 22 reusable components
│           ├── hooks/            # useGameSocket, useMatchmakingSocket, useQuickNav
│           ├── stores/           # auth, wallet, game, notification, property, admin
│           └── lib/              # api-client, socket-manager, cn
│
├── packages/
│   ├── api/                      # NestJS backend (~100 endpoints, 26 modules)
│   │   └── src/
│   │       ├── auth/             # Register, login, OTP, JWT refresh
│   │       ├── users/            # Profile CRUD, avatar
│   │       ├── kyc/              # Document upload (multipart) + eKYC
│   │       ├── wallet/           # Balance, deposit, withdraw
│   │       ├── payments/         # Razorpay orders + webhooks
│   │       ├── tournaments/      # CRUD, brackets, leaderboard
│   │       ├── games/            # Chess engine, WebSocket sessions
│   │       ├── matchmaking/      # ELO-based queue
│   │       ├── player-lives/     # 3/week + ₹49 extra life purchase
│   │       ├── fairplay/         # Anti-cheat (timing, engine correlation)
│   │       ├── rankings/         # Global ELO rankings
│   │       ├── notifications/    # In-app + WebSocket push
│   │       ├── property-owner/   # Owner portal (auth, CRUD, escrow, payouts)
│   │       ├── pricing/          # GST-inclusive pricing engine
│   │       ├── escrow/           # Agreement lifecycle
│   │       ├── progression/      # XP, 100 levels, 20 achievements
│   │       ├── scheduling/       # Cron: lives reset, rank recalc, badge eval
│   │       ├── transparency/     # Public property detail, recent winners
│   │       ├── admin/            # Super control panel (18 files)
│   │       ├── geofence/         # Block TG/AP/AS states
│   │       ├── tds/              # 30% TDS calculation
│   │       └── websocket/        # Redis adapter, JWT guard
│   ├── db/                       # Prisma schema (28 models) + migrations + seed
│   └── shared/                   # Types, constants, utils
│
├── docs/
│   ├── ARCHITECTURE.md           # Full system spec (1,814 lines)
│   └── LEGAL-COMPLIANCE.md       # Indian gaming law (419 lines)
├── scripts/
│   ├── setup-dev.sh              # One-command dev setup
│   └── generate-keys.sh          # RS256 JWT key generation
├── tasks/
│   └── todo.md                   # Development progress tracker
├── docker-compose.yml            # Postgres 16 + Redis 7 + MinIO
├── turbo.json
├── pnpm-workspace.yaml
└── tsconfig.base.json
```

## Quick Start

### Prerequisites

- Node.js 20+
- pnpm 9.15+
- Docker + Docker Compose

### One-Command Setup

```bash
bash scripts/setup-dev.sh
```

### Manual Setup

```bash
# Install dependencies
pnpm install

# Start infrastructure (Postgres, Redis, MinIO)
docker compose up -d

# Generate RS256 JWT keys
bash scripts/generate-keys.sh

# Generate Prisma client
pnpm db:generate

# Run database migrations
pnpm db:migrate

# Seed database (20 achievements)
pnpm db:seed
```

### Run

```bash
# Terminal 1 — API server
pnpm dev:api    # http://localhost:4000

# Terminal 2 — Web frontend
pnpm dev:web    # http://localhost:3000
```

### Local Services

| Service | URL | Credentials |
|---------|-----|-------------|
| API | http://localhost:4000/api/v1 | — |
| Web | http://localhost:3000 | — |
| MinIO Console | http://localhost:9001 | skillwin / skillwin_dev |
| PostgreSQL | localhost:5432 | skillwin / skillwin_dev |
| Redis | localhost:6379 | — |

## Scripts

```bash
pnpm dev            # Start all (Turborepo)
pnpm dev:api        # API only
pnpm dev:web        # Web only
pnpm build          # Build all packages
pnpm lint           # Lint all
pnpm test           # Run tests

# Database
pnpm db:generate    # Generate Prisma client
pnpm db:migrate     # Run migrations
pnpm db:seed        # Seed achievements
pnpm db:studio      # Open Prisma Studio GUI
pnpm db:reset       # Reset database (destructive)

pnpm clean          # Remove all node_modules + build artifacts
```

## Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection | `postgresql://skillwin:skillwin_dev@localhost:5432/skillwin` |
| `REDIS_URL` | Redis connection | `redis://localhost:6379` |
| `PORT` | API server port | `4000` |
| `CORS_ORIGIN` | Allowed frontend origin | `http://localhost:3000` |
| `JWT_ACCESS_EXPIRY` | Access token TTL | `15m` |
| `JWT_REFRESH_EXPIRY` | Refresh token TTL | `30d` |
| `S3_ENDPOINT` | Object storage | `http://localhost:9000` |
| `S3_ACCESS_KEY` | MinIO/S3 key | `skillwin` |
| `S3_SECRET_KEY` | MinIO/S3 secret | `skillwin_dev` |
| `RAZORPAY_KEY_ID` | Razorpay test key | — |
| `RAZORPAY_KEY_SECRET` | Razorpay secret | — |
| `RAZORPAY_WEBHOOK_SECRET` | Webhook verification | — |
| `KYC_ENCRYPTION_KEY` | AES-256 for KYC docs | — |
| `NEXT_PUBLIC_API_URL` | Frontend API base | `http://localhost:4000/api/v1` |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Frontend Razorpay key | — |

## Frontend Architecture

### Pages (21 routes)

**User Pages (15)**
| Route | Description |
|-------|------------|
| `/login` | Email/phone + password login |
| `/register` | 2-step registration (credentials + profile) |
| `/dashboard` | Wallet stats, KYC status, recent games, quick actions |
| `/play` | Time control selection + ELO matchmaking queue |
| `/game/[id]` | Interactive chess board with clocks, moves, draw/resign |
| `/games` | Game history table with results |
| `/tournaments` | Tournament list with status tabs |
| `/tournaments/[id]` | Tournament detail, join/leave, leaderboard |
| `/tournaments/my` | My tournament entries |
| `/wallet` | Razorpay deposit, withdrawal, transaction history |
| `/properties` | Property cards grid with filters |
| `/properties/[id]` | Property detail with image gallery |
| `/leaderboard` | Global ELO rankings (top 3 highlighted) |
| `/progression` | XP bar, level, achievements grid, badges, XP leaderboard |
| `/profile` | Stats, ranking, KYC document upload, edit profile |
| `/notifications` | Notification list with mark read |
| `/legal` | Skill declaration, GST/TDS info, state restrictions |

**Admin Pages (6)**
| Route | Description |
|-------|------------|
| `/admin/dashboard` | KPIs, revenue charts (Recharts), pending actions |
| `/admin/users` | User table, search, status changes (ban/suspend) |
| `/admin/kyc` | KYC queue, document preview, approve/reject |
| `/admin/finance` | Revenue trends, withdrawal approval, GST/TDS breakdown |
| `/admin/tournaments` | Create + manage tournaments |
| `/admin/properties` | Property management table |

### State Management (Zustand)

| Store | Purpose |
|-------|---------|
| `auth-store` | JWT tokens, user profile, persist to localStorage |
| `wallet-store` | Balance, transactions, deposit/withdraw flows |
| `game-store` | Chess state (FEN, clocks, moves), matchmaking queue |
| `notification-store` | Notifications list, unread count, WebSocket updates |
| `property-store` | Property list, filters, detail fetch |
| `admin-store` | Dashboard stats, users, KYC queue, revenue data |

### WebSocket Integration

| Namespace | Hook | Purpose |
|-----------|------|---------|
| `/matchmaking` | `useMatchmakingSocket` | Queue join/leave, game matched |
| `/game` | `useGameSocket` | Moves, resign, draw, reconnect |
| `/notifications` | `NotificationBell` | Real-time alerts + toasts |

### UI Components (22)

Button, GlowButton, Card, GlassCard, Input, Modal, Badge, Avatar, Table, Tabs, Spinner, Skeleton, StatCard, GradientText, ProgressBar, Tooltip, Dropdown, StatusBadge, EmptyState, ToastProvider, ErrorBoundary, QuickNav

### Design System

| Token | Value |
|-------|-------|
| BG Base | `#0f172a` |
| Surface | `#1e293b` |
| Primary | `#6366f1` (indigo) |
| Accent | `#06b6d4` (cyan) |
| Success | `#10b981` |
| Danger | `#f43f5e` |
| Warning | `#f59e0b` |
| Sans Font | Inter |
| Heading Font | Space Grotesk |
| Mono Font | JetBrains Mono |

Effects: glassmorphism (backdrop-blur-16px), glow shadows, fade-in/fade-up/scale-in animations.

## API Overview (~100 endpoints)

### REST

**Auth** — register, login, OTP send/verify, refresh, logout, password change

**Users** — profile CRUD, avatar upload, stats

**KYC** — status, document upload (multipart, 5MB, PDF/JPEG/PNG/WebP), list, delete

**Wallet** — balance, transactions, deposit (Razorpay order), verify deposit, withdraw

**Games** — history, session detail, moves

**Tournaments** — list, detail, join, leave, leaderboard, my entries

**Rankings** — global by game type, my rank, tournament rankings

**Lives** — get lives, status, purchase extra life (₹49)

**Progression** — XP/level, badges, achievements list, XP leaderboard

**Properties** — list, detail (public)

**Notifications** — list, unread count, mark read, mark all read

**Property Owner** — separate auth, property CRUD, escrow, payouts

**Admin** — users, KYC queue, tournaments, properties, finance, dashboard (7 KPIs), fraud flags, winner assignment

### WebSocket Namespaces

| Namespace | Client Events | Server Events |
|-----------|--------------|--------------|
| `/matchmaking` | `queue:join`, `queue:leave` | `queue:matched`, `queue:status` |
| `/game` | `game:move`, `game:resign`, `game:draw_offer/accept/decline`, `game:reconnect` | `game:state`, `game:move`, `game:end`, `game:draw_offered`, `game:opponent_disconnected` |
| `/notifications` | — | `notification` (real-time push) |

### Webhooks

- `POST /webhooks/razorpay` — Payment captured/failed (HMAC verified)

## Database (28 Prisma Models)

**Users** — User, KycDocument, Wallet, Transaction, PlayerLives, PlayerProgression, PlayerBadge, GlobalRanking

**Properties** — Property, PropertyDocument, PropertyOwner, OwnerKycDocument, EscrowAgreement, PropertyTransfer, OwnerPayout, PricingConfig

**Games** — Tournament, TournamentEntry, Leaderboard, GameSession, GameMove, Achievement, LifePurchase

**Admin** — AdminUser, AuditLog, FraudFlag, Notification, BlockedState

## Key User Flows

### Deposit Flow
```
User clicks "Add Money" → enters amount → initiateDeposit() → API creates Razorpay order
→ Razorpay Checkout SDK opens → user pays → handler callback → verifyDeposit() → wallet credited
→ Razorpay webhook also verifies (authoritative, idempotent via referenceId)
```

### Chess Game Flow
```
Select time control → check lives → joinQueue(chess, timeControl) → WebSocket /matchmaking
→ queue:matched → navigate to /game/[id] → useGameSocket connects to /game
→ game:state received → render Chessboard → onPieceDrop → client validates → makeMove()
→ server validates → broadcasts game:move → clocks update → game:end on checkmate/resign/timeout
```

### KYC Flow
```
Profile page → "Upload Document" → select type (Aadhaar/PAN/Voter/Passport)
→ enter document number → select file (PDF/JPEG/PNG/WebP, <5MB)
→ multipart POST /kyc/documents → document appears in list → Admin reviews in /admin/kyc
→ approve/reject → user sees updated status badge
```

## Legal Compliance

- **28% GST** on all entry fees (inclusive pricing)
- **30% TDS** on net winnings (Sec 194BA, Income Tax Act)
- **Geofencing** blocks Telangana, Andhra Pradesh, Assam + other restricted states
- **Pre-secured properties** — escrowed before tournament launch (not funded by entry fees)
- **100% skill-based** — Chess with ELO matchmaking, zero RNG
- **KYC mandatory** — Aadhaar eKYC via Signzy before withdrawals
- **18+ only** — Age verified at registration
- **Lives system** — Limits play to 3 games/week (responsible gaming)

See [docs/LEGAL-COMPLIANCE.md](docs/LEGAL-COMPLIANCE.md) for full analysis.

## Development Status

| Phase | Status | Description |
|-------|--------|-------------|
| 0. Foundation | Partial | Monorepo + DB + Redis done. CI/CD, linting pending |
| 1. Auth & Users | Done | Registration, login, KYC, geofencing |
| 2. Wallet & Payments | Done | Razorpay deposits + verification, withdrawals, TDS/GST |
| 3. Chess Engine | Done | Server engine + Chess UI + matchmaking + anti-cheat |
| 4. Lives & Tournaments | Done | Brackets, leaderboard, winner assignment, life purchase |
| 5. Production Modules | Done | 10 systems: owner portal, pricing, escrow, progression, admin |
| 5.5 Frontend Completion | Done | Razorpay SDK, KYC upload, progression page, legal page |
| 6. Quiz Game | Not Started | Quiz engine + question bank |
| 7. Polish & Launch | Partial | Notifications done. Security audit, mobile app pending |

**Backend: 90%** | **Frontend: 97%** | **Infrastructure: Local only**

## Architecture

```
┌─────────────────┐     ┌──────────────────┐     ┌──────────────┐
│  Next.js 14     │────▶│  NestJS + Fastify │────▶│ PostgreSQL   │
│  (App Router)   │     │  (~100 endpoints) │     │ (28 models)  │
│  21 routes      │     └────────┬─────────┘     └──────────────┘
│  6 Zustand      │              │
│  stores         │       ┌──────┴──────┐         ┌──────────────┐
└─────────────────┘       │  Socket.io  │────────▶│ Redis 7      │
         │                │  (3 ns)     │         │ (pub/sub +   │
         │                └─────────────┘         │  leaderboard)│
    Razorpay SDK                │                 └──────────────┘
    (checkout.js)    ┌──────────┼──────────┐
                     ▼          ▼          ▼      ┌──────────────┐
                /matchmaking  /game   /notifications│ MinIO / S3  │
                (ELO queue)  (chess)  (alerts)     │ (KYC docs)  │
                                                   └──────────────┘
```

**Production target:** Vercel (frontend) + AWS ECS Fargate (backend) + RDS + ElastiCache + Cloudflare R2/CDN

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for complete specification.

## License

Private. All rights reserved.
