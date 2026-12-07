import { PrismaPg } from "@prisma/adapter-pg";

import { Prisma, PrismaClient } from "../generated/prisma/client";

/** Cliente do Prisma ou de uma transação (`prisma.$transaction(async (tx) => ...)`). */
export type DbClient = Prisma.TransactionClient;

// Strip sslmode from the URL so it doesn't conflict with the explicit ssl config below.
const connectionString = (process.env.DATABASE_URL ?? "").replace(
  /([?&])sslmode=[^&]+&?/,
  "$1",
);

// Managed Postgres (DigitalOcean) uses a cert not in Node's trust store.
const adapter = new PrismaPg({
  connectionString,
  ssl: { rejectUnauthorized: false },
});

export const prisma = new PrismaClient({ adapter });
