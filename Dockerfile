# Daily Habit OS - production image for the self-hosted VPS.
#
# Three stages so the runtime image carries no compiler, no dev dependencies and
# no source: deps -> builder -> runner.
#
# Build:
#   docker build --build-arg APP_VERSION=$(git rev-parse HEAD) -t dailyhabitos-app .
#
# The image is deliberately not tagged `latest` by the deploy workflow; it uses
# the commit SHA, so a rollback is retagging rather than rebuilding.

# ──────────────────────────────────────────────────────────────────────────────
# Stage 1: dependencies
#
# Split from the build so that editing source does not re-download the whole
# dependency tree. This layer only busts when package*.json changes.
# ──────────────────────────────────────────────────────────────────────────────
FROM node:25-alpine AS deps
WORKDIR /app

# libc6-compat: some native modules are built against glibc and need the shim on
# Alpine's musl. sharp (pulled in by next, used for image optimisation) is the
# one that matters here.
RUN apk add --no-cache libc6-compat

COPY package.json package-lock.json ./

# `npm ci` not `npm install`: it installs exactly the lockfile, fails if the
# lockfile and package.json disagree, and never silently upgrades. A deploy that
# quietly resolves a different minor version than CI tested is not a deploy.
#
# --ignore-scripts is NOT used: sharp needs its postinstall to select the right
# prebuilt binary for linux/musl.
RUN npm ci

# ──────────────────────────────────────────────────────────────────────────────
# Stage 2: build
# ──────────────────────────────────────────────────────────────────────────────
FROM node:25-alpine AS builder
WORKDIR /app

RUN apk add --no-cache libc6-compat

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Baked into the bundle, so it must be present at build time rather than run
# time. Reported by /api/health and /api/ready as the running version.
ARG APP_VERSION=dev
ENV APP_VERSION=$APP_VERSION

# Telemetry stays off: this is someone else's server, and a build should not make
# outbound calls that are not part of the build.
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production

# NEXT_PUBLIC_* variables are inlined into the client bundle at build time, so
# they cannot come from the compose file at run time. Anything the browser needs
# has to be passed here. These are all public values by definition - never put a
# secret in a NEXT_PUBLIC_ variable, because it ships to every visitor.
ARG NEXT_PUBLIC_APP_URL=https://dailyhabitos.online
ARG NEXT_PUBLIC_GOOGLE_CLIENT_ID=""
ARG NEXT_PUBLIC_GOOGLE_API_KEY=""
ARG NEXT_PUBLIC_RAZORPAY_KEY_ID=""
ARG NEXT_PUBLIC_VAPID_PUBLIC_KEY=""
ARG NEXT_PUBLIC_GA_MEASUREMENT_ID=""
ARG NEXT_PUBLIC_TRACKING_ENABLED="true"
ARG NEXT_PUBLIC_SENTRY_DSN=""
ENV NEXT_PUBLIC_APP_URL=$NEXT_PUBLIC_APP_URL \
    NEXT_PUBLIC_GOOGLE_CLIENT_ID=$NEXT_PUBLIC_GOOGLE_CLIENT_ID \
    NEXT_PUBLIC_GOOGLE_API_KEY=$NEXT_PUBLIC_GOOGLE_API_KEY \
    NEXT_PUBLIC_RAZORPAY_KEY_ID=$NEXT_PUBLIC_RAZORPAY_KEY_ID \
    NEXT_PUBLIC_VAPID_PUBLIC_KEY=$NEXT_PUBLIC_VAPID_PUBLIC_KEY \
    NEXT_PUBLIC_GA_MEASUREMENT_ID=$NEXT_PUBLIC_GA_MEASUREMENT_ID \
    NEXT_PUBLIC_TRACKING_ENABLED=$NEXT_PUBLIC_TRACKING_ENABLED \
    NEXT_PUBLIC_SENTRY_DSN=$NEXT_PUBLIC_SENTRY_DSN

# A placeholder connection string. `next build` imports route modules to collect
# metadata, and the db layer throws if DATABASE_URL is absent - which would fail
# the build on a machine that has no database. Nothing connects during a build,
# so the value only has to parse. The real one arrives at run time.
ENV DATABASE_URL=postgres://build:build@127.0.0.1:5432/build?sslmode=disable
ENV SESSION_SECRET=build-time-placeholder-not-used-at-runtime-000000

RUN npm run build

# ──────────────────────────────────────────────────────────────────────────────
# Stage 3: runtime
# ──────────────────────────────────────────────────────────────────────────────
FROM node:25-alpine AS runner
WORKDIR /app

RUN apk add --no-cache libc6-compat

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
# Bind every interface *inside the container*. The host publishes this to
# 127.0.0.1 only, so it is still unreachable from outside; without this Next
# listens on the container's loopback and the published port answers nothing.
ENV HOSTNAME=0.0.0.0

# Run as a non-root user. If the app is ever compromised, the attacker lands as
# an unprivileged account with no write access to its own code, rather than as
# root inside a container that shares the host kernel.
RUN addgroup --system --gid 1001 nodejs \
 && adduser  --system --uid 1001 --ingroup nodejs nextjs

# public/ is served by the Next server and is not traced into standalone.
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

# The traced server plus only the node_modules it actually needs.
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
# Static assets are emitted outside the standalone bundle and must be placed at
# exactly this path or every CSS and JS request 404s.
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

ARG APP_VERSION=dev
ENV APP_VERSION=$APP_VERSION

USER nextjs

EXPOSE 3000

# Hits the app's own readiness endpoint, which checks the database connection
# rather than just whether the port is open - so a container that cannot reach
# Postgres is reported unhealthy instead of quietly serving errors.
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>{if(r.status!==200)throw new Error(r.status)}).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
