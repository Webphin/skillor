import process from 'node:process';
import { PrismaClient } from "@prisma/client";

import type { PrismaGlobal } from '../../types/server/database.ts';

const globalForPrisma = globalThis as unknown as PrismaGlobal;

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
