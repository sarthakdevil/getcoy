import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, beforeEach, describe, it } from "node:test";
import { SEED_PROFILES } from "../src/lib/profiles.ts";
import {
  handleGetFeed,
  handleGetMatches,
  handlePostReset,
  handlePostSwipe,
} from "../src/lib/route-handlers.ts";

const testDataFile = path.join(
  os.tmpdir(),
  `coy-discover-test-${process.pid}-${Date.now()}.json`,
);
process.env.COY_DATA_FILE = testDataFile;

describe("Coy Discover Backend & Privacy Guarantees", () => {
  beforeEach(async () => {
    await handlePostReset();
  });

  after(async () => {
    await fs.rm(testDataFile, { force: true });
  });

  it("seeds at least 30 profiles with a mix of pre-liked and non-liked users", () => {
    assert.ok(SEED_PROFILES.length >= 30);
    const likedCount = SEED_PROFILES.filter((p) => p.hasLikedUser).length;
    const unlikedCount = SEED_PROFILES.filter((p) => !p.hasLikedUser).length;
    assert.ok(likedCount > 0, "Expected some seeded profiles to have liked user");
    assert.ok(unlikedCount > 0, "Expected some seeded profiles to not have liked user");
  });

  it("GET /feed never reveals who has liked the user", async () => {
    const res = await handleGetFeed();
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      profiles: Record<string, unknown>[];
      remaining: number;
    };

    assert.equal(body.profiles.length, SEED_PROFILES.length);
    assert.equal(body.remaining, SEED_PROFILES.length);

    for (const profile of body.profiles) {
      assert.equal(
        "hasLikedUser" in profile,
        false,
        "hasLikedUser must never be exposed in GET /feed",
      );
      assert.ok(typeof profile.id === "string");
      assert.ok(typeof profile.name === "string");
      assert.ok(Array.isArray(profile.interests));
    }
  });

  it("creates a match ONLY on mutual like and never reveals one-way likes", async () => {
    const likedProfile = SEED_PROFILES.find((p) => p.hasLikedUser);
    const unlikedProfile = SEED_PROFILES.find((p) => !p.hasLikedUser);
    const passedLikedProfile = SEED_PROFILES.filter((p) => p.hasLikedUser)[1];

    assert.ok(likedProfile && unlikedProfile && passedLikedProfile);

    // 1. Like someone who hasn't liked the user -> no match
    const res1 = await handlePostSwipe(
      new Request("http://localhost/swipe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileId: unlikedProfile.id, action: "like" }),
      }),
    );
    assert.equal(res1.status, 200);
    const data1 = (await res1.json()) as { matched: boolean; match: unknown };
    assert.equal(data1.matched, false);
    assert.equal(data1.match, null);

    // 2. Pass someone who HAS liked the user -> no match
    const res2 = await handlePostSwipe(
      new Request("http://localhost/swipe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profileId: passedLikedProfile.id,
          action: "pass",
        }),
      }),
    );
    assert.equal(res2.status, 200);
    const data2 = (await res2.json()) as { matched: boolean; match: unknown };
    assert.equal(data2.matched, false);
    assert.equal(data2.match, null);

    // 3. Like someone who HAS liked the user -> mutual match!
    const res3 = await handlePostSwipe(
      new Request("http://localhost/swipe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileId: likedProfile.id, action: "like" }),
      }),
    );
    assert.equal(res3.status, 200);
    const data3 = (await res3.json()) as {
      matched: boolean;
      match: { profile: { id: string; name: string } } | null;
    };
    assert.equal(data3.matched, true);
    assert.equal(data3.match?.profile.id, likedProfile.id);

    // 4. GET /matches returns only the 1 mutual match
    const matchesRes = await handleGetMatches();
    assert.equal(matchesRes.status, 200);
    const matchesData = (await matchesRes.json()) as {
      matches: Array<{ profile: { id: string } }>;
      count: number;
    };
    assert.equal(matchesData.count, 1);
    assert.equal(matchesData.matches[0]?.profile.id, likedProfile.id);
    assert.equal("hasLikedUser" in matchesData.matches[0].profile, false);
  });

  it("never shows a swiped profile again and persists state to disk", async () => {
    const target = SEED_PROFILES[0];
    await handlePostSwipe(
      new Request("http://localhost/swipe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileId: target.id, action: "pass" }),
      }),
    );

    // Verify feed excludes target
    const feedRes = await handleGetFeed();
    const feedData = (await feedRes.json()) as {
      profiles: Array<{ id: string }>;
    };
    assert.equal(
      feedData.profiles.some((p) => p.id === target.id),
      false,
    );
    assert.equal(feedData.profiles.length, SEED_PROFILES.length - 1);

    // Re-swiping the same profile cannot overwrite the pass into a match
    const reswipeRes = await handlePostSwipe(
      new Request("http://localhost/swipe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileId: target.id, action: "like" }),
      }),
    );
    const reswipeData = (await reswipeRes.json()) as {
      alreadySwiped: boolean;
      matched: boolean;
    };
    assert.equal(reswipeData.alreadySwiped, true);
    assert.equal(reswipeData.matched, false);

    // Verify JSON file exists on disk
    const raw = await fs.readFile(testDataFile, "utf8");
    const persisted = JSON.parse(raw) as { swipes: Record<string, unknown> };
    assert.ok(target.id in persisted.swipes);
  });

  it("validates swipe payloads and returns 400 / 404 on invalid input", async () => {
    const badAction = await handlePostSwipe(
      new Request("http://localhost/swipe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileId: "prof-01", action: "superlike" }),
      }),
    );
    assert.equal(badAction.status, 400);

    const missingProfile = await handlePostSwipe(
      new Request("http://localhost/swipe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileId: "prof-does-not-exist", action: "like" }),
      }),
    );
    assert.equal(missingProfile.status, 404);
  });
});
