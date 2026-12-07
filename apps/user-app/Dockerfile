# ref: https://turborepo.dev/docs/guides/tools/docker#the-problem

# skeleton

FROM node:26-alpine AS base

# apk is Alpine's package manager.
#
# libc6-compat is an Alpine Linux package providing compatibility files 
# and dynamic linker symlinks so binaries compiled against the GNU C Library (glibc) 
# can run on Alpine's musl C library
# 
# pre-compiled Node.js tools has native binaries built 
# specifically for glibc
# Most Linux systems use glibc as their core C library to 
# talk to the Linux kernel.
# but our alpine linux uses muslc
# so libc6-compat acts as a translator so that they can run 
# in muslc without any issue
RUN apk add --no-cache libc6-compat

# Corepack ensures that every project uses the correct version 
# of its package manager (defined in the project's package.json under packageManager), 
# rather than whatever version happens to be installed globally on your system.
# 
# Keeps package manager versions consistent across machines and CI/CD environments
RUN npm install -g corepack
RUN corepack enable

# Set working directory where application code will be copied
WORKDIR /app

# ---
FROM base AS prepare
# Pin a release compatible with the turbo version in your repository.
# match `pnpm turbo --version` because
# Your package.json says ^2.10.5, so your lockfile may have resolved to a newer 2.x
ARG TURBO_VERSION=2.10.6 
RUN npm install -g turbo@${TURBO_VERSION}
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

ARG NEXT_PUBLIC_MOCK_BANK_URL
ARG NEXT_PUBLIC_USER_APP_URL
ARG NEXT_PUBLIC_MERCHANT_APP_URL
ENV NEXT_PUBLIC_MOCK_BANK_URL=$NEXT_PUBLIC_MOCK_BANK_URL
ENV NEXT_PUBLIC_USER_APP_URL=$NEXT_PUBLIC_USER_APP_URL
ENV NEXT_PUBLIC_MERCHANT_APP_URL=$NEXT_PUBLIC_MERCHANT_APP_URL
# `prisma generate` takes prisma.config.ts into consideration
# prisma config has env("DIRECT_DATABASE_URL")
# `prisma generate` gives err if prisma.config.ts don't find DIRECT_DATABASE_URL
ENV DATABASE_URL="postgresql://dummy:dummy@localhost:5432/dummy"
ENV DIRECT_DATABASE_URL="postgresql://dummy:dummy@localhost:5432/dummy" 
ENV NEXTAUTH_SECRET="build-time-secret-placeholder-minimum-32-chars"

RUN pnpm turbo build --filter=user-app

# ---
FROM base AS runner
# openssl is the requirement for prisma v7
RUN apk add --no-cache openssl

# If your project needs to listen to a specific port or hostname, 
# you can define PORT or HOSTNAME environment variables before 
# running server.js. For example, `run PORT=8080 HOSTNAME=0.0.0.0 node server.js` 
# to start the server on http://0.0.0.0:8080. (from next.js docs)
ENV NODE_ENV=production
ENV PORT=3002
#  a local Loopback interface (127.0.0.1)
# HOSTNAME 0.0.0.0 means it accepts connections across all 
# network interfaces on the machine—including eth0, Wi-Fi, or 
# loopback—not just one.
ENV HOSTNAME=0.0.0.0

# Don't run production as root for security reasons
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs
USER nextjs

# Automatically leverage output traces to reduce image size
COPY --from=builder --chown=nextjs:nodejs /app/apps/user-app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/apps/user-app/.next/static ./apps/user-app/.next/static

# This EXPOSE is just the metadata/documentation for 
# conrtainer tools like Docker Compose and Kubernetes 
# and it tells them which port the application inside 
# the container is listening on.
EXPOSE 3002

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3002/api/health').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"

CMD ["node", "apps/user-app/server.js"]
