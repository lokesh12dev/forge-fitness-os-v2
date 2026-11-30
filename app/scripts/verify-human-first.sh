#!/usr/bin/env bash
set -euo pipefail

test_dir=$(mktemp -d /tmp/forge-human-first.XXXXXX)
trap 'rm -f "$test_dir/verify.db" "$test_dir/verify.db-shm" "$test_dir/verify.db-wal"; rmdir "$test_dir"' EXIT
# The Playwright test provisions roles in this disposable local database.
unset TURSO_DATABASE_URL TURSO_AUTH_TOKEN DATABASE_URL
export FORGE_DATABASE_URL="file://$test_dir/verify.db"
export BETTER_AUTH_SECRET
BETTER_AUTH_SECRET=$(openssl rand -hex 32)
export FORGE_E2E_PORT="${FORGE_E2E_PORT:-3100}"
export BETTER_AUTH_URL="http://127.0.0.1:$FORGE_E2E_PORT"
export NEXT_PUBLIC_APP_URL="$BETTER_AUTH_URL"
# Local fixture values only. Browser checks send signed webhook fixtures and
# never submit a Razorpay checkout.
export RAZORPAY_KEY_ID=rzp_test_forgefixture
export RAZORPAY_KEY_SECRET
RAZORPAY_KEY_SECRET=$(openssl rand -hex 32)
export RAZORPAY_WEBHOOK_SECRET
RAZORPAY_WEBHOOK_SECRET=$(openssl rand -hex 32)
export FORGE_E2E_ISOLATED=1
export DEMO_MODE=true

npm run db:migrate
if [[ "${1:-}" == "--all" ]]; then
  npm run db:seed
  npm run lint
  npm run test:contrast
  npm test
  npm run build
  npm run test:e2e -- --workers=1
else
  npm run test:e2e -- tests/human-coaching.spec.ts tests/v4-marketplace.spec.ts --workers=1
fi
