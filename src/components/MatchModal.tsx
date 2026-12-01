"use client";

import { useEffect } from "react";
import type { MatchRecord } from "@/lib/types";
import { ProfileAvatar } from "./ProfileAvatar";

interface MatchModalProps {
  match: MatchRecord;
  onKeepSwiping: () => void;
  onViewMatches: () => void;
}

export function MatchModal({
  match,
  onKeepSwiping,
  onViewMatches,
}: MatchModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onKeepSwiping();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onKeepSwiping]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-5 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="match-modal-title"
      onClick={onKeepSwiping}
      data-testid="match-modal"
    >
      <div
        className="w-full max-w-[360px] rounded-3xl bg-gradient-to-b from-rose-500 via-rose-600 to-zinc-950 p-6 text-center text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-rose-100">
          <span>Mutual Crush</span>
        </div>

        <h2
          id="match-modal-title"
          className="mt-3 text-3xl font-extrabold tracking-tight"
        >
          It&apos;s a match!
        </h2>
        <p className="mt-1.5 text-sm text-rose-100/90">
          You and <span className="font-semibold text-white">{match.profile.name}</span> both liked each other.
        </p>

        <div className="mt-6 flex items-center justify-center -space-x-4">
          <div className="h-24 w-24 rounded-full border-4 border-white/90 bg-gradient-to-br from-zinc-800 to-zinc-950 flex items-center justify-center shadow-lg">
            <span className="text-lg font-bold tracking-tight text-white">
              You
            </span>
          </div>
          <div className="h-24 w-24 rounded-full border-4 border-white/90 overflow-hidden shadow-lg">
            <ProfileAvatar
              src={match.profile.photo}
              name={match.profile.name}
              accentColor={match.profile.accentColor}
              className="h-full w-full"
            />
          </div>
        </div>

        <p className="mt-4 text-xs text-white/75">
          {match.profile.location}
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onViewMatches}
            className="w-full rounded-2xl bg-white py-3 text-sm font-bold text-rose-600 shadow-md transition hover:bg-rose-50 active:scale-[0.99] cursor-pointer"
          >
            View Matches
          </button>
          <button
            type="button"
            onClick={onKeepSwiping}
            className="w-full rounded-2xl bg-white/15 py-3 text-sm font-semibold text-white transition hover:bg-white/25 active:scale-[0.99] cursor-pointer"
          >
            Keep Swiping
          </button>
        </div>
      </div>
    </div>
  );
}
