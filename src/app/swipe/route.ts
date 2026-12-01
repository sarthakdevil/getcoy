import { handlePostSwipe } from "@/lib/route-handlers";

export async function POST(request: Request) {
  return handlePostSwipe(request);
}
