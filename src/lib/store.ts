import { promises as fs } from "node:fs";
import path from "node:path";
import { PROFILE_MAP, SEED_PROFILES, toPublicProfile } from "./profiles.ts";
import type {
  MatchRecord,
  PublicProfile,
  StoreState,
  SwipeAction,
} from "./types.ts";

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NotFoundError";
  }
}

export interface SwipeResult {
  recorded: boolean;
  alreadySwiped: boolean;
  matched: boolean;
  match: MatchRecord | null;
}

const EMPTY_STATE: StoreState = {
  swipes: {},
  matches: {},
};

let lockQueue: Promise<void> = Promise.resolve();

function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const result = lockQueue.then(fn, fn);
  lockQueue = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

export function getDataFilePath(): string {
  return (
    process.env.COY_DATA_FILE ??
    path.join(process.cwd(), "data", "coy-discover.json")
  );
}

async function readState(): Promise<StoreState> {
  const filePath = getDataFilePath();
  try {
    const raw = await fs.readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as Partial<StoreState>;
    return {
      swipes: parsed.swipes && typeof parsed.swipes === "object" ? parsed.swipes : {},
      matches:
        parsed.matches && typeof parsed.matches === "object" ? parsed.matches : {},
    };
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") {
      return { swipes: {}, matches: {} };
    }
    throw err;
  }
}

async function writeState(state: StoreState): Promise<void> {
  const filePath = getDataFilePath();
  const dir = path.dirname(filePath);
  await fs.mkdir(dir, { recursive: true });
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(state, null, 2), "utf8");
  await fs.rename(tmpPath, filePath);
}

export async function getFeed(): Promise<PublicProfile[]> {
  return withLock(async () => {
    const state = await readState();
    return SEED_PROFILES.filter((profile) => !(profile.id in state.swipes)).map(
      toPublicProfile,
    );
  });
}

export async function recordSwipe(
  profileId: string,
  action: SwipeAction,
): Promise<SwipeResult> {
  if (typeof profileId !== "string" || profileId.trim().length === 0) {
    throw new ValidationError("profileId is required.");
  }
  if (action !== "like" && action !== "pass") {
    throw new ValidationError("action must be 'like' or 'pass'.");
  }

  const profile = PROFILE_MAP.get(profileId);
  if (!profile) {
    throw new NotFoundError(`Profile '${profileId}' not found.`);
  }

  return withLock(async () => {
    const state = await readState();

    // Never allow a previously swiped profile to be re-swiped or alter state.
    if (profileId in state.swipes) {
      const existingMatchAt = state.matches[profileId];
      return {
        recorded: false,
        alreadySwiped: true,
        matched: Boolean(existingMatchAt),
        match: existingMatchAt
          ? { profile: toPublicProfile(profile), matchedAt: existingMatchAt }
          : null,
      };
    }

    const now = new Date().toISOString();
    state.swipes[profileId] = {
      profileId,
      action,
      swipedAt: now,
    };

    // Core Coy privacy & matching rule: a match occurs ONLY on mutual like.
    const matched = action === "like" && profile.hasLikedUser === true;
    let match: MatchRecord | null = null;

    if (matched) {
      state.matches[profileId] = now;
      match = {
        profile: toPublicProfile(profile),
        matchedAt: now,
      };
    }

    await writeState(state);

    return {
      recorded: true,
      alreadySwiped: false,
      matched,
      match,
    };
  });
}

export async function getMatches(): Promise<MatchRecord[]> {
  return withLock(async () => {
    const state = await readState();
    const records: MatchRecord[] = [];

    for (const [profileId, matchedAt] of Object.entries(state.matches)) {
      const profile = PROFILE_MAP.get(profileId);
      const swipe = state.swipes[profileId];
      if (!profile || swipe?.action !== "like" || !profile.hasLikedUser) {
        continue;
      }
      records.push({
        profile: toPublicProfile(profile),
        matchedAt,
      });
    }

    records.sort((a, b) => b.matchedAt.localeCompare(a.matchedAt));
    return records;
  });
}

export async function resetStore(): Promise<void> {
  return withLock(async () => {
    await writeState({
      swipes: { ...EMPTY_STATE.swipes },
      matches: { ...EMPTY_STATE.matches },
    });
  });
}
