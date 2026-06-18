import "dotenv/config";
import { prisma } from '../lib/db/prisma';

async function main() {
  try {
    console.log("Querying users via Prisma...");
    const users = await prisma.user.findMany();
    console.log("Prisma users:", users);
  } catch (err) {
    console.error("Prisma query failed:", err);
  }
}

main();
