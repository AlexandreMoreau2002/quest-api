#!/bin/sh
set -eu

prisma_cli='./node_modules/.bin/prisma'
prisma_schema='./prisma/schema.prisma'

if [ -x "$prisma_cli" ] && [ -f "$prisma_schema" ]; then
  "$prisma_cli" migrate deploy
  if [ -f './prisma/seed.ts' ]; then
    "$prisma_cli" db seed
  else
    echo 'Prisma seed is not configured; skipping seed.'
  fi
elif [ ! -e "$prisma_cli" ] && [ ! -e "$prisma_schema" ]; then
  echo 'Prisma is not configured; skipping migrations and seed.'
else
  echo 'Prisma configuration is incomplete: both Prisma CLI and prisma/schema.prisma are required.' >&2
  exit 1
fi

exec "$@"
