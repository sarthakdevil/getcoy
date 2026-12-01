"use client";

import { useCallback, useEffect, useState } from "react";
import type { MatchRecord, PublicProfile, SwipeAction } from "@/lib/types";
import { MatchModal } from "./MatchModal";
import { MatchesView } from "./MatchesView";
import { SwipeCard } from "./SwipeCard";

type MainTab = "home" | "discover";
type DiscoverView = "cards" | "matches";

export function CoyApp() {
  const [activeTab, setActiveTab] = useState<MainTab>("discover");
  const [discoverView, setDiscoverView] = useState<DiscoverView>("cards");

  const [feed, setFeed] = useState<PublicProfile[]>([]);
  const [matches, setMatches] = useState<MatchRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [exitingDirection, setExitingDirection] = useState<SwipeAction | null>(
    null,
  );
  const [isSwiping, setIsSwiping] = useState(false);
  const [activeMatch, setActiveMatch] = useState<MatchRecord | null>(null);
  const [isResetting, setIsResetting] = useState(false);

  const refreshData = useCallback(async () => {
    try {
      const [feedRes, matchesRes] = await Promise.all([
        fetch("/feed", { cache: "no-store" }),
        fetch("/matches", { cache: "no-store" }),
      ]);
      if (!feedRes.ok || !matchesRes.ok) {
        throw new Error("Failed to load discovery data.");
      }
      const feedData = (await feedRes.json()) as { profiles: PublicProfile[] };
      const matchesData = (await matchesRes.json()) as {
        matches: MatchRecord[];
      };
      setFeed(feedData.profiles);
      setMatches(matchesData.matches);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong loading Coy.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [feedRes, matchesRes] = await Promise.all([
          fetch("/feed", { cache: "no-store" }),
          fetch("/matches", { cache: "no-store" }),
        ]);
        if (!feedRes.ok || !matchesRes.ok) {
          throw new Error("Failed to load discovery data.");
        }
        const feedData = (await feedRes.json()) as {
          profiles: PublicProfile[];
        };
        const matchesData = (await matchesRes.json()) as {
          matches: MatchRecord[];
        };
        if (!cancelled) {
          setFeed(feedData.profiles);
          setMatches(matchesData.matches);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong loading Coy.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSwipe = useCallback(
    async (profileId: string, action: SwipeAction) => {
      if (isSwiping) return;
      setIsSwiping(true);
      setExitingDirection(null);

      // Optimistically remove the swiped card so the next card promotes cleanly.
      setFeed((prev) => prev.filter((p) => p.id !== profileId));

      try {
        const res = await fetch("/swipe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ profileId, action }),
        });

        if (!res.ok) {
          throw new Error("Could not save your swipe.");
        }

        const result = (await res.json()) as {
          matched: boolean;
          match: MatchRecord | null;
        };

        if (result.matched && result.match) {
          const newMatch = result.match;
          setMatches((prev) => {
            if (prev.some((m) => m.profile.id === newMatch.profile.id)) {
              return prev;
            }
            return [newMatch, ...prev];
          });
          setActiveMatch(newMatch);
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to record swipe.",
        );
        // Re-sync with server on error.
        refreshData();
      } finally {
        setIsSwiping(false);
      }
    },
    [isSwiping, refreshData],
  );

  const triggerButtonSwipe = useCallback(
    (action: SwipeAction) => {
      if (isSwiping || exitingDirection || feed.length === 0 || activeMatch) {
        return;
      }
      setExitingDirection(action);
    },
    [activeMatch, exitingDirection, feed.length, isSwiping],
  );

  // Desktop keyboard support: Left Arrow = Pass, Right Arrow = Like
  useEffect(() => {
    if (activeTab !== "discover" || discoverView !== "cards" || activeMatch) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        triggerButtonSwipe("pass");
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        triggerButtonSwipe("like");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeMatch, activeTab, discoverView, triggerButtonSwipe]);

  const handleResetDemo = async () => {
    setIsResetting(true);
    try {
      const res = await fetch("/reset", { method: "POST" });
      if (!res.ok) throw new Error("Failed to reset demo.");
      setDiscoverView("cards");
      setLoading(true);
      await refreshData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reset failed.");
    } finally {
      setIsResetting(false);
    }
  };

  const topProfile = feed[0];
  const nextProfile = feed[1];

  return (
    <div className="min-h-dvh w-full bg-stone-100 flex items-center justify-center sm:p-4">
      <div className="relative flex h-dvh sm:h-[820px] sm:max-h-[92dvh] w-full max-w-[430px] flex-col overflow-hidden bg-stone-50 sm:rounded-[36px] sm:border sm:border-zinc-200/80 sm:shadow-[0_24px_60px_-15px_rgba(0,0,0,0.16)]">
        {/* Main Content Area */}
        {activeTab === "home" ? (
          <main
            className="flex-1 bg-stone-50"
            aria-label="Home"
            data-testid="home-tab-blank"
          />
        ) : (
          <main className="flex flex-1 flex-col overflow-hidden">
            {/* Discover Header */}
            <header className="flex items-center justify-between px-5 pb-3 pt-4">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-rose-500 text-sm font-black tracking-tight text-white shadow-xs">
                  c
                </span>
                <span className="text-xl font-extrabold tracking-tight text-zinc-900">
                  coy
                </span>
              </div>

              {/* Sub-navigation: Discover vs Matches */}
              <div
                className="inline-flex rounded-full bg-zinc-200/75 p-1"
                role="tablist"
                aria-label="Discover views"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={discoverView === "cards"}
                  onClick={() => setDiscoverView("cards")}
                  className={`rounded-full px-3.5 py-1 text-xs font-semibold transition cursor-pointer ${
                    discoverView === "cards"
                      ? "bg-white text-zinc-900 shadow-xs"
                      : "text-zinc-600 hover:text-zinc-900"
                  }`}
                >
                  Discover
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={discoverView === "matches"}
                  onClick={() => setDiscoverView("matches")}
                  className={`flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold transition cursor-pointer ${
                    discoverView === "matches"
                      ? "bg-white text-zinc-900 shadow-xs"
                      : "text-zinc-600 hover:text-zinc-900"
                  }`}
                >
                  <span>Matches</span>
                  <span
                    className={`inline-flex min-w-[18px] items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                      matches.length > 0
                        ? "bg-rose-500 text-white"
                        : "bg-zinc-300 text-zinc-700"
                    }`}
                  >
                    {matches.length}
                  </span>
                </button>
              </div>
            </header>

            {error && (
              <div className="mx-4 mb-2 flex items-center justify-between rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700 border border-rose-200">
                <span>{error}</span>
                <button
                  type="button"
                  onClick={() => setError(null)}
                  className="ml-2 font-bold text-rose-900 cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}

            {discoverView === "matches" ? (
              <MatchesView
                matches={matches}
                loading={loading}
                onGoToDiscover={() => setDiscoverView("cards")}
              />
            ) : (
              <div className="flex flex-1 flex-col justify-between px-4 pb-4 pt-1">
                {/* Card Stack Area */}
                <div className="relative flex-1 w-full">
                  {loading ? (
                    <div className="absolute inset-0 animate-pulse rounded-3xl bg-zinc-200/80" />
                  ) : topProfile ? (
                    <>
                      {nextProfile && (
                        <SwipeCard
                          key={nextProfile.id}
                          profile={nextProfile}
                          isTop={false}
                          exitingDirection={null}
                          onSwipe={handleSwipe}
                        />
                      )}
                      <SwipeCard
                        key={topProfile.id}
                        profile={topProfile}
                        isTop={true}
                        exitingDirection={exitingDirection}
                        onSwipe={handleSwipe}
                      />
                    </>
                  ) : (
                    <div
                      className="flex h-full flex-col items-center justify-center rounded-3xl border border-dashed border-zinc-300 bg-white px-6 text-center"
                      data-testid="empty-feed-state"
                    >
                      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-zinc-100 text-zinc-500">
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={1.8}
                          className="h-8 w-8"
                          aria-hidden="true"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"
                          />
                        </svg>
                      </div>
                      <h3 className="mt-4 text-lg font-bold text-zinc-900">
                        You&apos;ve seen everyone!
                      </h3>
                      <p className="mt-1.5 max-w-[260px] text-sm text-zinc-500">
                        There are no more profiles in your feed right now. Check
                        your mutual matches or reset the demo to swipe again.
                      </p>
                      <div className="mt-6 flex flex-col gap-2.5 w-full max-w-[220px]">
                        <button
                          type="button"
                          onClick={() => setDiscoverView("matches")}
                          className="w-full rounded-full bg-rose-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-600 cursor-pointer"
                        >
                          View Matches ({matches.length})
                        </button>
                        <button
                          type="button"
                          onClick={handleResetDemo}
                          disabled={isResetting}
                          className="w-full rounded-full border border-zinc-300 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-50 cursor-pointer"
                        >
                          {isResetting ? "Resetting..." : "Reset Demo"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Action Controls (Desktop & Tap-friendly) */}
                {!loading && topProfile && (
                  <div className="mt-4 flex flex-col items-center gap-1.5">
                    <div className="flex items-center justify-center gap-6">
                      <button
                        type="button"
                        onClick={() => triggerButtonSwipe("pass")}
                        disabled={isSwiping || Boolean(exitingDirection)}
                        aria-label="Pass"
                        data-testid="pass-button"
                        className="flex h-14 w-14 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-600 shadow-md transition hover:scale-105 hover:border-rose-200 hover:text-rose-500 active:scale-95 disabled:opacity-50 cursor-pointer"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2.5}
                          className="h-6 w-6"
                          aria-hidden="true"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M6 18L18 6M6 6l12 12"
                          />
                        </svg>
                      </button>

                      <button
                        type="button"
                        onClick={() => triggerButtonSwipe("like")}
                        disabled={isSwiping || Boolean(exitingDirection)}
                        aria-label="Like"
                        data-testid="like-button"
                        className="flex h-16 w-16 items-center justify-center rounded-full bg-rose-500 text-white shadow-lg shadow-rose-500/30 transition hover:scale-105 hover:bg-rose-600 active:scale-95 disabled:opacity-50 cursor-pointer"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill="currentColor"
                          className="h-7 w-7"
                          aria-hidden="true"
                        >
                          <path d="M11.645 20.91l-.007-.003-.022-.012a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0112 5.052 5.5 5.5 0 0116.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.219l-.022.012-.007.004-.003.001a.752.752 0 01-.704 0l-.003-.001z" />
                        </svg>
                      </button>
                    </div>
                    <p className="hidden sm:block text-[11px] font-medium text-zinc-400">
                      Drag card or use ← Pass · Like →
                    </p>
                  </div>
                )}
              </div>
            )}
          </main>
        )}

        {/* Bottom Tab Bar: Home (blank) & Discover */}
        <nav
          className="flex h-16 shrink-0 items-center justify-around border-t border-zinc-200/80 bg-white/95 px-6 backdrop-blur-md"
          aria-label="Main navigation"
        >
          <button
            type="button"
            onClick={() => setActiveTab("home")}
            className={`flex flex-col items-center gap-0.5 px-6 py-1.5 transition cursor-pointer ${
              activeTab === "home"
                ? "text-zinc-900"
                : "text-zinc-400 hover:text-zinc-600"
            }`}
            aria-current={activeTab === "home" ? "page" : undefined}
            data-testid="tab-home"
          >
            <svg
              viewBox="0 0 24 24"
              fill={activeTab === "home" ? "currentColor" : "none"}
              stroke="currentColor"
              strokeWidth={1.8}
              className="h-6 w-6"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25"
              />
            </svg>
            <span className="text-[11px] font-semibold">Home</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("discover")}
            className={`flex flex-col items-center gap-0.5 px-6 py-1.5 transition cursor-pointer ${
              activeTab === "discover"
                ? "text-rose-500"
                : "text-zinc-400 hover:text-zinc-600"
            }`}
            aria-current={activeTab === "discover" ? "page" : undefined}
            data-testid="tab-discover"
          >
            <svg
              viewBox="0 0 24 24"
              fill={activeTab === "discover" ? "currentColor" : "none"}
              stroke="currentColor"
              strokeWidth={1.8}
              className="h-6 w-6"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15.362 5.214A8.252 8.252 0 0112 21 8.25 8.25 0 016.038 7.048 8.287 8.287 0 009 9.6a8.983 8.983 0 013.361-6.867 8.21 8.21 0 003 2.48z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 18a3.75 3.75 0 00.495-7.467 5.99 5.99 0 00-1.925 3.546 5.974 5.974 0 01-2.133-1A3.75 3.75 0 0012 18z"
              />
            </svg>
            <span className="text-[11px] font-semibold">Discover</span>
          </button>
        </nav>

        {/* "It's a match!" Modal */}
        {activeMatch && (
          <MatchModal
            match={activeMatch}
            onKeepSwiping={() => setActiveMatch(null)}
            onViewMatches={() => {
              setActiveMatch(null);
              setDiscoverView("matches");
            }}
          />
        )}
      </div>
    </div>
  );
}
