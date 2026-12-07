# ref: https://turborepo.dev/docs/guides/tools/docker#the-problem
FROM node:26-alpine AS base
RUN apk add --no-cache libc6-compat 
RUN npm install -g corepack
RUN corepack enable
WORKDIR /app

# ---
FROM base AS prepare
ARG TURBO_VERSION=2.10.6 
RUN npm install -g turbo@${TURBO_VERSION}
COPY . .
RUN turbo prune merchant-app --docker

# ---
FROM base AS builder
COPY --from=prepare /app/out/json/ .
RUN pnpm install --frozen-lockfile

COPY --from=prepare /app/out/full/ .

ARG NEXT_PUBLIC_MOCK_BANK_URL
ARG NEXT_PUBLIC_USER_APP_URL
ARG NEXT_PUBLIC_MERCHANT_APP_URL
ENV NEXT_PUBLIC_MOCK_BANK_URL=$NEXT_PUBLIC_MOCK_BANK_URL
ENV NEXT_PUBLIC_USER_APP_URL=$NEXT_PUBLIC_USER_APP_URL
ENV NEXT_PUBLIC_MERCHANT_APP_URL=$NEXT_PUBLIC_MERCHANT_APP_URL

ENV DATABASE_URL="postgresql://dummy:dummy@localhost:5432/dummy"
ENV DIRECT_DATABASE_URL="postgresql://dummy:dummy@localhost:5432/dummy" 
ENV NEXTAUTH_SECRET="build-time-secret-placeholder-minimum-32-chars"

RUN pnpm turbo build --filter=merchant-app

# ---
FROM base AS runner
# openssl is the requirement for prisma v7
RUN apk add --no-cache openssl
ENV NODE_ENV=production
ENV PORT=3003
ENV HOSTNAME=0.0.0.0 

# Don't run production as root for security reasons
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs
USER nextjs

COPY --from=builder --chown=nextjs:nodejs /app/apps/merchant-app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/apps/merchant-app/.next/static ./apps/merchant-app/.next/static

EXPOSE 3003

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3003/api/health').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"

CMD ["node", "apps/merchant-app/server.js"]
