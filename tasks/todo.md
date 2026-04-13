# SkillWin — Development Todo

## Status: Phase 5.5 Complete ✅ | Backend + Frontend Production-Ready

---

## Phase 0: Foundation (Weeks 1-2)
- [x] Monorepo setup (pnpm workspaces)
- [x] PostgreSQL schema + Prisma migrations (28 models)
- [x] Redis setup
- [ ] AWS infrastructure (Terraform)
- [ ] CI/CD pipeline (GitHub Actions)
- [ ] ESLint + Prettier + Husky

## Phase 1: Auth & Users (Weeks 3-4)
- [x] Registration (phone + OTP)
- [x] Login (password + OTP)
- [x] JWT auth (access + refresh)
- [x] User profile CRUD
- [x] KYC upload + eKYC (Signzy)
- [x] Geofencing (state blocking)
- [x] Admin: User management
- [x] Admin: KYC review queue

## Phase 2: Wallet & Payments (Weeks 5-6)
- [x] Wallet system
- [x] Razorpay deposit flow
- [x] Withdrawal flow + admin approval
- [x] Transaction history
- [x] TDS calculation engine
- [x] GST tracking
- [x] Admin: Financial dashboard

## Phase 3: Chess Game Engine (Weeks 7-10)
- [x] Server-side chess engine (chess.js)
- [x] WebSocket game server (Socket.io)
- [x] Matchmaking (ELO-based)
- [x] Chess UI (react-chessboard)
- [x] Clock synchronization
- [x] Reconnection handling
- [x] Anti-cheat baseline (fairplay module)
- [ ] Game replay viewer

## Phase 4: Lives & Tournaments (Weeks 11-13)
- [x] Life system (3/week + reset + streak bonus + extra life purchase)
- [x] Tournament CRUD (admin)
- [x] Registration + fee deduction
- [x] Single-elimination bracket system
- [x] Live leaderboard (Redis sorted sets)
- [x] Winner determination + auto-assign
- [x] Admin: Tournament management

## Phase 5: Production Modules (10 Systems) ✅
- [x] Property Owner module (auth + profile + property CRUD)
- [x] Pricing Engine (28% GST inclusive, revenue split)
- [x] Escrow system (agreement lifecycle, property security)
- [x] Life system enhancement (Rs.49 extra life purchase, weekly reset cron)
- [x] Player Progression (XP/levels/100-level system + 20 achievements)
- [x] Admin Super Control (property verification, transfer management, owner KYC)
- [x] Admin Dashboard (7 overview endpoints, pipeline, revenue, fraud, growth)
- [x] Winner Assignment (EventEmitter: tournament.completed → auto-assign property)
- [x] Trust/Transparency (public property detail, recent winners, tournament financials)
- [x] Scheduling (3 cron jobs: weekly lives reset, 6h rank recalc, daily badge eval)
- [x] Cross-module wiring (games → progression XP, tournament → winner assignment)

## Phase 6: Quiz Game (Weeks 17-18)
- [ ] Quiz engine + question bank
- [ ] Timed questions with scoring
- [ ] Quiz UI
- [ ] Admin: Question bank management

## Phase 7: Polish & Launch (Weeks 19-22)
- [x] Fraud detection system (fairplay module)
- [x] Notification system (in-app + WebSocket push)
- [x] Responsible gaming features
- [x] Legal pages (Skill Declaration, GST/TDS, state restrictions)
- [ ] Security audit (VAPT)
- [ ] Performance optimization + load testing
- [ ] Flutter mobile app MVP
- [x] Next.js frontend completion (21 routes, Razorpay, KYC, progression, legal)

## Phase 5.5: Frontend Completion ✅
- [x] Razorpay Checkout SDK integration (wallet page)
- [x] KYC document upload UI (profile page, multipart)
- [x] Progression page (XP, levels, achievements, badges, leaderboard)
- [x] Extra life purchase flow (₹49, lives display + play page)
- [x] Legal & compliance page (skill declaration, tax, state restrictions)
- [x] Footer with legal disclaimers + 18+ badge
- [x] Sidebar + quick nav updated with new routes

---

## Phase 5 Review

### New Prisma Models (10)
PropertyOwner, OwnerKycDocument, EscrowAgreement, PricingConfig, OwnerPayout, PropertyTransfer, LifePurchase, PlayerProgression, Achievement, PlayerBadge

### New NestJS Modules (7)
PropertyOwnerModule, PricingModule, EscrowModule, SchedulingModule, ProgressionModule, TransparencyModule + extended AdminModule

### New API Endpoints (~68)
- Property Owner: 15 endpoints (register, login, profile, KYC, property CRUD, escrow, payouts)
- Pricing: 4 endpoints (CRUD + calculate)
- Escrow: 6 endpoints (CRUD + lifecycle)
- Player Lives: 2 new (status, purchase)
- Progression: 4 endpoints (profile, badges, achievements, leaderboard)
- Admin Property: 10 endpoints (list, verify, reject, documents, create-tournament, duplicates)
- Admin Transfer: 4 endpoints (list, detail, update-status, dispute)
- Admin Owner: 5 endpoints (list, detail, KYC verify/reject, deactivate)
- Admin Dashboard: 7 endpoints (overview, pipeline, revenue, fraud, pending, growth, stats)
- Admin Winner: 1 endpoint (manual assign)
- Transparency: 3 endpoints (public property, recent winners, tournament financials)

### Dependencies Added
@nestjs/schedule, @nestjs/event-emitter, @nestjs/mapped-types

### Build Status
- `packages/shared`: ✅ compiles clean
- `packages/api`: ✅ compiles clean (0 errors)
