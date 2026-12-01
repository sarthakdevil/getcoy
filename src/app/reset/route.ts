import { handlePostReset } from "@/lib/route-handlers";

export async function POST() {
  return handlePostReset();
}
