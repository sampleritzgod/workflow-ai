import { createCorsair } from "corsair";
import { gmail } from "@corsair-dev/gmail";
import { googlecalendar } from "@corsair-dev/googlecalendar";
import { pgPool } from "@/lib/db/pg";

type CorsairInstance = ReturnType<typeof createCorsair>;

const globalForCorsair = globalThis as unknown as {
  corsair: CorsairInstance | undefined;
};

function createCorsairClient(): CorsairInstance {
  if (!process.env.CORSAIR_KEK) {
    throw new Error("CORSAIR_KEK environment variable is required");
  }

  return createCorsair({
    plugins: [gmail({ authType: "oauth_2" }), googlecalendar({ authType: "oauth_2" })],
    database: pgPool,
    kek: process.env.CORSAIR_KEK,
    multiTenancy: true,
  });
}

export function getCorsair(): CorsairInstance {
  if (!globalForCorsair.corsair) {
    globalForCorsair.corsair = createCorsairClient();
  }
  return globalForCorsair.corsair;
}
