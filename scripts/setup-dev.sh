#!/bin/bash
# One-command dev setup for SkillWin
set -e

echo "=== SkillWin Dev Setup ==="

# 1. Copy env file if not exists
if [ ! -f .env ]; then
  cp .env.example .env
  echo "Created .env from .env.example — update Razorpay keys before using payments."
fi

# 2. Start Docker services
echo "Starting PostgreSQL, Redis, MinIO..."
docker compose up -d

# 3. Wait for services
echo "Waiting for services to be healthy..."
sleep 5

# 4. Install dependencies
echo "Installing dependencies..."
pnpm install

# 5. Generate RS256 keys
echo "Generating JWT keys..."
bash scripts/generate-keys.sh

# 6. Generate Prisma client
echo "Generating Prisma client..."
pnpm db:generate

# 7. Run migrations
echo "Running database migrations..."
pnpm db:migrate

# 8. Seed database
echo "Seeding database..."
pnpm db:seed

echo ""
echo "=== Setup Complete ==="
echo "API:   pnpm dev:api  (http://localhost:4000)"
echo "Web:   pnpm dev:web  (http://localhost:3000)"
echo "MinIO: http://localhost:9001 (skillwin/skillwin_dev)"
