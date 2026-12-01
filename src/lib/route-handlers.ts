import {
  getFeed,
  getMatches,
  NotFoundError,
  recordSwipe,
  resetStore,
  ValidationError,
} from "./store.ts";
import type { SwipeAction } from "./types.ts";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

export async function handleGetFeed(): Promise<Response> {
  try {
    const profiles = await getFeed();
    return Response.json(
      { profiles, remaining: profiles.length },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch (err) {
    console.error("GET /feed error:", err);
    return Response.json(
      { error: "Failed to load feed." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}

export async function handlePostSwipe(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "Invalid JSON request body." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  if (!body || typeof body !== "object") {
    return Response.json(
      { error: "Request body must be a JSON object." },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const { profileId, action } = body as {
    profileId?: unknown;
    action?: unknown;
  };

  try {
    const result = await recordSwipe(
      profileId as string,
      action as SwipeAction,
    );
    return Response.json(result, { status: 200, headers: NO_STORE_HEADERS });
  } catch (err) {
    if (err instanceof ValidationError) {
      return Response.json(
        { error: err.message },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }
    if (err instanceof NotFoundError) {
      return Response.json(
        { error: err.message },
        { status: 404, headers: NO_STORE_HEADERS },
      );
    }
    console.error("POST /swipe error:", err);
    return Response.json(
      { error: "Failed to record swipe." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}

export async function handleGetMatches(): Promise<Response> {
  try {
    const matches = await getMatches();
    return Response.json(
      { matches, count: matches.length },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch (err) {
    console.error("GET /matches error:", err);
    return Response.json(
      { error: "Failed to load matches." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}

export async function handlePostReset(): Promise<Response> {
  try {
    await resetStore();
    return Response.json(
      { ok: true },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch (err) {
    console.error("POST /reset error:", err);
    return Response.json(
      { error: "Failed to reset store." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}
