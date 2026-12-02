# ref: https://turborepo.dev/docs/guides/tools/docker#the-problem

# skeleton

FROM node:26-alpine AS base

# apk is Alpine's package manager.
#
# libc6-compat is an Alpine Linux package providing compatibility files 
# and dynamic linker symlinks so binaries compiled against the GNU C Library (glibc) 
# can run on Alpine's musl C library
RUN apk add --no-cache libc6-compat

# Corepack ensures that every project uses the correct version 
# of its package manager (defined in the project's package.json under packageManager), 
# rather than whatever version happens to be installed globally on your system.
# 
# Keeps package manager versions consistent across machines and CI/CD environments
RUN corepack enable

# Set working directory where application code will be copied
WORKDIR /app

# ---
FROM base AS prepare
RUN apk add --no-cache curl
# Pin a release compatible with the turbo version in your repository.
# match `pnpm turbo --version`
ARG TURBO_VERSION=2.10.5 
RUN set -eu; \
    case "$(uname -m)" in \
      x86_64) target=x86_64-unknown-linux-musl ;; \
      aarch64) target=aarch64-unknown-linux-musl ;; \
      *) echo 'Unsupported architecture' >&2; exit 1 ;; \
    esac; \
    archive="turbo-$TURBO_VERSION-$target.tar.gz"; \
    release="https://github.com/vercel/turborepo/releases/download/v$TURBO_VERSION"; \
    cd /tmp; \
    curl -fsSL "$release/SHA256SUMS" -o SHA256SUMS; \
    curl -fsSL "$release/$archive" -o "$archive"; \
    awk -v name="$archive" '$2 == name && NF == 2 { print }' SHA256SUMS > turbo-checksum; \
    [ "$(wc -l < turbo-checksum)" -eq 1 ]; \
    sha256sum -c turbo-checksum; \
    [ "$(tar -tzf "$archive")" = turbo ]; \
    tar -xzf "$archive" -C /usr/local/bin turbo; \
    chmod 755 /usr/local/bin/turbo; \
    rm SHA256SUMS turbo-checksum "$archive"
COPY . .

# Add lockfile and package.json's of isolated subworkspace
# Generate a partial monorepo with a pruned lockfile for a target workspace.
# Assuming "user-app" is the name entered in the project's package.json: { name: "user-app" }

# This produces a mini-monorepo in /app/out 
# containing only user-app and the packages it depends on
# --docker splits the output into:
# => `out/json/`
# => `out/full/`
# => `out/pnpm-lock.yaml`
RUN turbo prune user-app --docker

# ---
FROM base AS builder
# First install the dependencies (as they change less often)
COPY --from=prepare /app/out/json/ .
RUN pnpm install --frozen-lockfile

COPY --from=prepare /app/out/full/ .

# `prisma generate` takes prisma.config.ts into consideration
# prisma config has env("DIRECT_DATABASE_URL")
# `prisma generate` gives err if prisma.config.ts don't find DIRECT_DATABASE_URL
ARG DIRECT_DATABASE_URL="postgresql://dummy:dummy@localhost:5432/dummy" 
ENV DIRECT_DATABASE_URL=$DIRECT_DATABASE_URL

RUN pnpm turbo build --filter=user-app

# ---
FROM base AS runner
ENV NODE_ENV=production PORT=3002 HOSTNAME=0.0.0.0
# Don't run production as root for security reasons
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs
USER nextjs

# Automatically leverage output traces to reduce image size
COPY --from=builder --chown=nextjs:nodejs /app/apps/user-app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/apps/user-app/.next/static ./apps/user-app/.next/static

EXPOSE 3002
CMD ["node", "apps/user-app/server.js"]
