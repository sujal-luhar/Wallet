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
RUN turbo prune mock-bank --docker

# ---
FROM base AS builder
COPY --from=prepare /app/out/json/ .
RUN pnpm install --frozen-lockfile

COPY --from=prepare /app/out/full/ .

ENV DATABASE_URL="postgresql://dummy:dummy@localhost:5432/dummy"
ENV DIRECT_DATABASE_URL="postgresql://dummy:dummy@localhost:5432/dummy" 

RUN pnpm turbo build --filter=mock-bank

# ---
FROM base AS runner
# openssl is the requirement for prisma v7
RUN apk add --no-cache openssl
ENV NODE_ENV=production

# Don't run production as root for security reasons
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 appuser
USER appuser

COPY --from=builder --chown=appuser:nodejs /app ./

EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3001)+'/health').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"

WORKDIR /app/apps/mock-bank
CMD ["node", "--import", "tsx", "index.ts"]