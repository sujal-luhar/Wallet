import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const url = process.env.DATABASE_URL;

if (!url) {
  throw new Error(
    "DATABASE_URL is missing! Run `node scripts/setup.mjs` or copy .env.example to .env in this app and in packages/db.",
  );
}

// In Production, use Neon's Connection Pooler URL.
// Any plain postgres:// URL (local Docker, Neon direct, etc.) uses the pg driver adapter.

const createClient = (): PrismaClient => {
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString: url }),
  });
};

const globalForPrisma = globalThis as unknown as {
  prismaGlobal: PrismaClient | undefined;
};

export const db = globalForPrisma.prismaGlobal ?? createClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prismaGlobal = db;
}

export { Prisma } from "@prisma/client";
export { TxnStatus, TxnType } from "@prisma/client";
