#!/usr/bin/env bash
set -eu
: "${PORT:?}" "${DATABASE_URL:?}" "${OWNER_CLERK_ID:?}" "${RENDER_EXTERNAL_URL:?}" "${NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY:?}" "${CLERK_SECRET_KEY:?}" "${PRIVATE_KEY:?}"
(cd packages/db && bunx prisma migrate deploy)
trap 'kill $(jobs -pr) 2>/dev/null || true' EXIT
(cd apps/api && exec bun run index.ts) &
(cd apps/hub && exec bun run index.ts) &
node -e 'const net=require("net");let n=0;function check(){const s=net.connect(8081,"127.0.0.1",()=>s.end());s.on("error",()=>{if(++n>60)process.exit(1);setTimeout(check,500)})}check()'
(cd apps/validator && exec bun run index.ts) &
(cd apps/frontend && exec bun run start -H 0.0.0.0 -p "$PORT") &
wait -n
exit 1
