# SkillWin - Development Workflow

## Table of Contents

- [Environment Setup](#environment-setup)
- [Daily Development](#daily-development)
- [Monorepo Structure](#monorepo-structure)
- [Adding Features](#adding-features)
- [Database Changes](#database-changes)
- [API Development](#api-development)
- [Frontend Development](#frontend-development)
- [WebSocket Development](#websocket-development)
- [Testing](#testing)
- [Code Quality](#code-quality)
- [Deployment Pipeline](#deployment-pipeline)
- [Troubleshooting](#troubleshooting)

---

## Environment Setup

### First-Time Setup

```bash
cd Property-App
bash scripts/setup-dev.sh
```

### Manual Setup (step-by-step)

```bash
# 1. Install dependencies
pnpm install

# 2. Start infrastructure
docker compose up -d

# 3. Copy environment
cp .env.example .env

# 4. Generate JWT RS256 keys
bash scripts/generate-keys.sh

# 5. Generate Prisma client
pnpm db:generate

# 6. Run migrations
pnpm db:migrate

# 7. Seed database (20 achievements)
pnpm db:seed
```

### Verify Setup

| Check | Command | Expected |
|-------|---------|----------|
| Docker | docker compose ps | 3 services healthy |
| Postgres | docker exec skillwin-postgres pg_isready | accepting connections |
| Redis | docker exec skillwin-redis redis-cli ping | PONG |
| MinIO | Open http://localhost:9001 | Login page |
| API | pnpm dev:api then http://localhost:4000/api/v1 | JSON response |
| Web | pnpm dev:web then http://localhost:3000 | Login page |

---

## Daily Development

### Start Everything

```bash
# Terminal 1 - Infrastructure (if not running)
docker compose up -d

# Terminal 2 - API server (hot-reload)
pnpm dev:api

# Terminal 3 - Web frontend (hot-reload)
pnpm dev:web
```

### Single Terminal

```bash
pnpm dev   # Turborepo runs API + Web concurrently
```

### Stop

```bash
docker compose down   # Stop Postgres/Redis/MinIO
```

### Reset Database (destructive)

```bash
pnpm db:reset    # Drops all tables, reruns migrations + seed
```

### Inspect Database

```bash
pnpm db:studio   # Opens Prisma Studio at http://localhost:5555
```

---

## Monorepo Structure

```
Property-App/
  apps/web/          Next.js 14 frontend
  packages/api/      NestJS backend
  packages/db/       Prisma schema + migrations + seed
  packages/shared/   Shared types, constants, utils
  scripts/           Setup + key generation
  docs/              Architecture + legal specs
  tasks/             Progress tracking
```

### Package Dependencies

```
apps/web     --> packages/shared
packages/api --> packages/db, packages/shared
packages/db  --> standalone (Prisma)
```

### Turborepo Tasks

| Command | Scope | What It Does |
|---------|-------|-------------|
| pnpm dev | All | Start API + Web concurrently |
| pnpm dev:api | API only | NestJS with hot-reload |
| pnpm dev:web | Web only | Next.js dev server |
| pnpm build | All | Build in dependency order |
| pnpm lint | All | Run linters |
| pnpm test | All | Run test suites |
| pnpm clean | All | Remove node_modules + builds |

---

## Adding Features

### Backend Feature (NestJS Module)

```bash
# 1. Create module directory
mkdir -p packages/api/src/my-feature

# 2. Create standard files:
#    my-feature.module.ts
#    my-feature.controller.ts
#    my-feature.service.ts
#    my-feature.dto.ts

# 3. Register in app.module.ts imports

# 4. If DB needed: update schema.prisma
#    then: pnpm db:generate && pnpm db:migrate
```

**NestJS Patterns:**
- Controllers use @ApiTags() + @ApiBearerAuth()
- Guards: JwtAuthGuard for auth, AdminGuard for admin
- DTOs: class-validator decorators
- Services inject PrismaService from @skillwin/db
- Pagination: page/limit params, return data + meta

### Frontend Feature (Next.js Page)

```bash
# 1. Create page directory
mkdir -p apps/web/src/app/(main)/my-feature

# 2. Create page.tsx with 'use client'

# 3. Add to sidebar navigation
#    File: components/layout/sidebar.tsx

# 4. Add to quick nav (Cmd+K)
#    File: hooks/use-quick-nav.ts

# 5. Add to mobile tabs if primary nav
#    File: components/layout/mobile-tabs.tsx
```

**Frontend Patterns:**
- State: Zustand stores in src/stores/
- API calls: apiClient.get() / apiClient.post()
- Multipart: Raw fetch() with FormData + Bearer token
- Errors: try/catch + toast.error() from sonner
- Loading: isLoading state + Spinner component
- Animations: stagger + fadeUp Framer Motion variants

---

## Database Changes

### Add or Modify a Model

```bash
# 1. Edit packages/db/prisma/schema.prisma

# 2. Generate migration
pnpm db:migrate

# 3. Regenerate Prisma client
pnpm db:generate

# 4. Restart API server
```

### Schema Conventions

- IDs: cuid() (not UUID)
- Timestamps: Always createdAt + updatedAt
- Enums: PascalCase name, UPPER_CASE values
- Relations: Define both sides
- Table names: snake_case via @@map()
- Indexes: @@index for frequently queried fields

### Seed Data

```bash
# File: packages/db/prisma/seed.ts
# Seeds: 20 achievements
pnpm db:seed
```

---

## API Development

### Endpoint Checklist

1. Define DTO with class-validator decorators
2. Create controller method with HTTP decorator
3. Add @UseGuards(JwtAuthGuard) for protected routes
4. Add @UseGuards(AdminGuard) for admin routes
5. Implement service method with Prisma queries
6. Return paginated format for lists
7. Use NestJS exceptions for errors

### API URL Pattern

```
Base:  /api/v1
Auth:  /api/v1/auth/register, /login, /refresh
Users: /api/v1/users/me, /profile
Admin: /api/v1/admin/users, /kyc, /finance
```

### Test API Manually

```bash
# Health check
curl http://localhost:4000/api/v1

# Register
curl -X POST http://localhost:4000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"Test1234!"}'

# Authenticated request
curl http://localhost:4000/api/v1/users/me \
  -H "Authorization: Bearer ACCESS_TOKEN"
```

---

## Frontend Development

### Component Hierarchy

```
Layout (sidebar + header + footer)
  Page (route-level)
    StatCard grid (metrics)
    Card sections (content)
    Table (data lists)
    Modal (actions)
    EmptyState (no data)
```

### Available UI Components (22)

| Component | Usage |
|-----------|-------|
| Button, GlowButton | Actions, primary CTAs |
| Card, CardContent | Content sections |
| GlassCard | Glassmorphism cards |
| Input | Form fields |
| Modal | Dialogs, confirmations |
| Badge, StatusBadge | Status labels |
| Avatar | User photos (sm/md/lg/xl/2xl) |
| Table, Thead, Tbody, Tr, Th, Td | Data tables |
| Tabs, TabList, Tab, TabPanel | Tab navigation |
| Spinner, Skeleton | Loading states |
| StatCard | Metric cards |
| GradientText | Page headers |
| ProgressBar | Progress indicators |
| Tooltip | Hover info |
| Dropdown | Select menus |
| EmptyState | No-data fallback |
| ErrorBoundary | Error catch |

### Zustand Store Pattern

```
Create store with create() from zustand
  - State fields: data[], isLoading, error
  - Actions: fetchData, createItem, updateItem
  - API calls via apiClient from lib/api-client
  - Only auth-store uses persist middleware
```

---

## WebSocket Development

### Architecture

```
Client (socketManager) <-> Socket.io Server (Redis adapter) <-> Modules
```

### Namespaces

| Namespace | Purpose | Auth |
|-----------|---------|------|
| /matchmaking | ELO queue, game matching | JWT |
| /game | Chess moves, resign, draw | JWT |
| /notifications | Real-time alerts | JWT |

### Client Hooks

```
useMatchmakingSocket - queue:join/leave/matched
useGameSocket        - moves/resign/draw/reconnect
NotificationBell     - real-time unread count
```

### Adding WebSocket Events

**Server:** Use @SubscribeMessage('event') in gateway

**Client:** socket.emit('event', data) and socket.on('response', handler)

---

## Testing

### Run Tests

```bash
pnpm test          # All packages
```

### TypeScript Check

```bash
cd apps/web && npx tsc --noEmit       # Frontend
cd packages/api && npx tsc --noEmit   # Backend
```

### Manual Testing Checklist

| Flow | Steps |
|------|-------|
| Auth | Register, Login, See dashboard, Logout |
| Deposit | Wallet, Add Money, Razorpay opens, Pay, Balance updates |
| KYC | Profile, Upload Document, Select type, Upload file, See in list |
| Chess | Play, Select time, Queue, Match, Board, Move pieces |
| Tournament | List, Join, Fee deducted, See in My Tournaments |
| Progression | Tab, XP bar, Achievements, Badges |

---

## Code Quality

### Style Guide

- TypeScript: Strict mode, minimize any
- Components: Functional only, hooks for state
- Naming: camelCase vars, PascalCase components, UPPER_CASE constants
- Imports: Absolute @/ (frontend), relative (backend same module)
- Files: kebab-case

### Design Tokens

| Token | Color |
|-------|-------|
| bg-bg-base | #0f172a (page background) |
| bg-surface | #1e293b (cards, panels) |
| text-primary | #6366f1 (indigo, brand) |
| text-accent | #06b6d4 (cyan, secondary) |
| text-success | #10b981 |
| text-danger | #f43f5e |
| text-warning | #f59e0b |
| text-slate-100 | headings |
| text-slate-300 | body text |
| text-slate-500 | muted text |

### Build Check

```bash
pnpm build   # Must pass 0 errors before deploy
```

---

## Deployment Pipeline

### Current State

Local only via Docker Compose. No CI/CD yet.

### Target Architecture

```
GitHub push --> GitHub Actions
                  |
       Vercel    AWS ECR    Prisma
       (Web)     ECS        Migrate
                 Fargate
                 (API)
                  |
       RDS     ElastiCache   R2/S3
       Postgres  Redis       Files
```

### Manual Deploy Steps

**Frontend (Vercel):**
1. Connect GitHub repo
2. Root directory: apps/web
3. Build: pnpm build
4. Env: NEXT_PUBLIC_API_URL, NEXT_PUBLIC_RAZORPAY_KEY_ID

**Backend (AWS ECS):**
1. Build Docker image
2. Push to ECR
3. Update ECS task definition
4. Set env vars from .env.example

**Database:**
1. RDS PostgreSQL 16 (ap-south-1)
2. DATABASE_URL=rds-url pnpm db:migrate
3. DATABASE_URL=rds-url pnpm db:seed

### Environment Matrix

| Variable | Local | Production |
|----------|-------|-----------|
| DATABASE_URL | Docker localhost | RDS endpoint |
| REDIS_URL | Docker localhost | ElastiCache |
| S3_ENDPOINT | MinIO localhost | Cloudflare R2 |
| RAZORPAY_KEY_ID | rzp_test_* | rzp_live_* |
| CORS_ORIGIN | http://localhost:3000 | https://skillwin.in |
| NODE_ENV | development | production |

---

## Troubleshooting

### Common Issues

| Problem | Fix |
|---------|-----|
| Cannot find module @skillwin/db | Run pnpm db:generate |
| Cannot find module @skillwin/shared | Run pnpm build from root |
| Port 4000/3000 in use | lsof -ti:4000 then kill |
| Prisma client out of date | pnpm db:generate after schema change |
| Docker not starting | docker compose down then up -d |
| Redis connection refused | Check docker compose ps |
| JWT errors | Regenerate: bash scripts/generate-keys.sh |
| Razorpay not opening | Check NEXT_PUBLIC_RAZORPAY_KEY_ID in .env |
| CORS errors | Check CORS_ORIGIN matches frontend URL |
| WebSocket won't connect | Ensure API running, check browser console |
| pnpm install fails | Delete node_modules + lockfile, retry |
| MinIO unreachable | Restart: docker compose restart minio |

### Debug Tools

```bash
# API logs - prints to terminal
pnpm dev:api

# Database GUI
pnpm db:studio

# Redis CLI
docker exec skillwin-redis redis-cli

# MinIO console
open http://localhost:9001
```

### Reset Everything (Nuclear)

```bash
docker compose down -v   # Remove all data
docker compose up -d     # Fresh containers
pnpm db:migrate          # Recreate tables
pnpm db:seed             # Re-seed
```

---

## Remaining Work

### Priority (Next Up)

- [ ] CI/CD pipeline (GitHub Actions)
- [ ] ESLint + Prettier config
- [ ] Pre-commit hooks (Husky + lint-staged)
- [ ] Quiz game engine (Phase 6)
- [ ] Game replay viewer
- [ ] Flutter mobile app MVP
- [ ] Security audit (VAPT)
- [ ] AWS Terraform infrastructure
- [ ] Load testing

### Done

- [x] Backend: 26 modules, 100 endpoints, 28 models
- [x] Frontend: 21 routes, 22 components, 6 stores, 3 WS hooks
- [x] Razorpay checkout integration
- [x] KYC document upload UI
- [x] Progression page (XP/levels/achievements/badges)
- [x] Extra life purchase flow
- [x] Legal and compliance page
- [x] Docker Compose setup
- [x] Setup scripts
- [x] JWT RS256 key generation

See tasks/todo.md for detailed phase tracking.
