# syntax=docker/dockerfile:1

# ── builder ──────────────────────────────────────────────────────────────────
FROM node:22-slim AS builder

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@12.31.0 --activate

COPY package.json pnpm-lock.yaml* .npmrc* ./
RUN pnpm install --frozen-lockfile

COPY tsconfig.json tsconfig.build.json nest-cli.json ./
COPY src ./src

RUN pnpm run build

# ── production ───────────────────────────────────────────────────────────────
FROM node:22-slim AS production

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@12.31.0 --activate

COPY package.json pnpm-lock.yaml* .npmrc* ./
RUN pnpm install --frozen-lockfile --prod

COPY --from=builder /app/dist ./dist

RUN addgroup --system --gid 1001 appgroup \
    && adduser --system --uid 1001 --ingroup appgroup appuser

USER appuser

EXPOSE 7133

HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "fetch('http://localhost:7133/health').then(r=>r.ok?process.exit(0):process.exit(1)).catch(()=>process.exit(1))"

CMD ["node", "dist/main"]
