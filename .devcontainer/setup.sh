#!/usr/bin/env bash
# One-time setup for Codespaces / Dev Containers: dependencies, env file, 150,000 seeded tasks.
set -euo pipefail
npm ci
[ -f .env ] || cp .env.example .env
npm run db:setup
echo "Ready. Start the API with: npm run api   and the UI with: npm run dev"
echo "Run the checks with: npm test"
