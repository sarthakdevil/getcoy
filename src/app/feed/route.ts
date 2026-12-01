import { connection } from "next/server";
import { handleGetFeed } from "@/lib/route-handlers";

export async function GET() {
  await connection();
  return handleGetFeed();
}
