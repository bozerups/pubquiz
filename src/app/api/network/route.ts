import { networkInterfaces } from "node:os";
import { connection } from "next/server";

export async function GET() {
  await connection();
  const nets = networkInterfaces();
  const addresses: string[] = [];

  for (const entries of Object.values(nets)) {
    for (const entry of entries ?? []) {
      if (entry.family === "IPv4" && !entry.internal) {
        addresses.push(entry.address);
      }
    }
  }

  return Response.json({
    addresses,
    port: process.env.PORT ?? "3000",
  });
}
