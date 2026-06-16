import { getCorsair } from "@/lib/corsair/client";
import { prisma } from "@/lib/db/prisma";

export async function getTenantCorsair(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { corsairTenantId: true },
  });

  return getCorsair().withTenant(user.corsairTenantId);
}

export async function getCorsairTenantId(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { corsairTenantId: true },
  });

  return user.corsairTenantId;
}
