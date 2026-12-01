"use client";

import type { MatchRecord } from "@/lib/types";
import { ProfileAvatar } from "./ProfileAvatar";

interface MatchesViewProps {
  matches: MatchRecord[];
  loading: boolean;
  onGoToDiscover: () => void;
}

function formatMatchTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Recently";
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function MatchesView({
  matches,
  loading,
  onGoToDiscover,
}: MatchesViewProps) {
  if (loading) {
    return (
      <div className="space-y-3 p-4">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-24 animate-pulse rounded-2xl bg-zinc-200/80"
          />
        ))}
      </div>
    );
  }

  if (matches.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-rose-50 text-rose-500">
          <svg
            viewBox="0 0 24 24"
            fill="currentColor"
            className="h-8 w-8"
            aria-hidden="true"
          >
            <path d="M11.645 20.91l-.007-.003-.022-.012a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0112 5.052 5.5 5.5 0 0116.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.219l-.022.012-.007.004-.003.001a.752.752 0 01-.704 0l-.003-.001z" />
          </svg>
        </div>
        <h3 className="mt-4 text-lg font-bold text-zinc-900">
          No mutual matches yet
        </h3>
        <p className="mt-1.5 max-w-[260px] text-sm text-zinc-500">
          Likes stay private on Coy until both of you swipe right. Keep
          exploring!
        </p>
        <button
          type="button"
          onClick={onGoToDiscover}
          className="mt-5 rounded-full bg-rose-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-600 active:scale-95 cursor-pointer"
        >
          Back to Discover
        </button>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 pb-6 pt-2" data-testid="matches-list">
      <p className="mb-3 text-xs font-medium text-zinc-500">
        Mutual matches only — Coy never reveals unrequited likes.
      </p>
      <div className="space-y-3">
        {matches.map(({ profile, matchedAt }) => (
          <div
            key={profile.id}
            className="flex gap-3.5 rounded-2xl border border-zinc-200/80 bg-white p-3.5 shadow-xs"
          >
            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl">
              <ProfileAvatar
                src={profile.photo}
                name={profile.name}
                accentColor={profile.accentColor}
                className="h-full w-full"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <h4 className="truncate text-base font-bold text-zinc-900">
                  {profile.name}, {profile.age}
                </h4>
                <span className="shrink-0 text-[11px] font-medium text-rose-500">
                  {formatMatchTime(matchedAt)}
                </span>
              </div>
              <p className="text-xs font-medium text-zinc-500">
                {profile.location}
              </p>
              <p className="mt-1 line-clamp-2 text-xs text-zinc-600">
                {profile.bio}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
