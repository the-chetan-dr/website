#!/usr/bin/env bash
set -eu
node deploy/prepare.mjs
bun install --linker hoisted
(cd packages/db && bunx prisma generate)
(cd apps/frontend && bun run build)
