import { connection } from "next/server";
import { handleGetMatches } from "@/lib/route-handlers";

export async function GET() {
  await connection();
  return handleGetMatches();
}
