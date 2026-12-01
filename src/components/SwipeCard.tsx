"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PublicProfile, SwipeAction } from "@/lib/types";
import { ProfileAvatar } from "./ProfileAvatar";

interface SwipeCardProps {
  profile: PublicProfile;
  isTop: boolean;
  exitingDirection: SwipeAction | null;
  onSwipe: (profileId: string, action: SwipeAction) => void;
}

const SWIPE_THRESHOLD_PX = 95;
const FLY_OUT_X = 520;

export function SwipeCard({
  profile,
  isTop,
  exitingDirection,
  onSwipe,
}: SwipeCardProps) {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [flyDirection, setFlyDirection] = useState<SwipeAction | null>(null);

  const dragStartRef = useRef<{ x: number; y: number; time: number } | null>(
    null,
  );
  const hasCommittedRef = useRef(false);

  const commitSwipe = useCallback(
    (action: SwipeAction) => {
      if (hasCommittedRef.current) return;
      hasCommittedRef.current = true;
      setIsDragging(false);
      setFlyDirection(action);
      window.setTimeout(() => {
        onSwipe(profile.id, action);
      }, 220);
    },
    [onSwipe, profile.id],
  );

  // Handle programmatic swipe triggered by Pass / Like buttons or keyboard.
  useEffect(() => {
    if (isTop && exitingDirection && !hasCommittedRef.current) {
      commitSwipe(exitingDirection);
    }
  }, [commitSwipe, exitingDirection, isTop]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isTop || hasCommittedRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = { x: e.clientX, y: e.clientY, time: Date.now() };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isTop || !isDragging || !dragStartRef.current || hasCommittedRef.current) {
      return;
    }
    const dx = e.clientX - dragStartRef.current.x;
    const dy = (e.clientY - dragStartRef.current.y) * 0.25;
    setOffset({ x: dx, y: dy });
  };

  const handlePointerEnd = () => {
    if (!isTop || !isDragging || !dragStartRef.current) return;
    const elapsed = Math.max(1, Date.now() - dragStartRef.current.time);
    const velocity = Math.abs(offset.x) / elapsed; // px/ms

    const passedThreshold =
      Math.abs(offset.x) >= SWIPE_THRESHOLD_PX ||
      (velocity > 0.45 && Math.abs(offset.x) > 40);

    dragStartRef.current = null;

    if (passedThreshold && offset.x !== 0) {
      commitSwipe(offset.x > 0 ? "like" : "pass");
    } else {
      setIsDragging(false);
      setOffset({ x: 0, y: 0 });
    }
  };

  const activeDirection = flyDirection;
  const tx = activeDirection
    ? activeDirection === "like"
      ? FLY_OUT_X
      : -FLY_OUT_X
    : offset.x;
  const ty = activeDirection ? 24 : offset.y;
  const rotate = activeDirection
    ? activeDirection === "like"
      ? 20
      : -20
    : offset.x * 0.055;

  const likeOpacity =
    activeDirection === "like"
      ? 1
      : Math.min(1, Math.max(0, (offset.x - 18) / 80));
  const passOpacity =
    activeDirection === "pass"
      ? 1
      : Math.min(1, Math.max(0, (-offset.x - 18) / 80));

  const cardStyle: React.CSSProperties = isTop
    ? {
        transform: `translate3d(${tx}px, ${ty}px, 0) rotate(${rotate}deg)`,
        opacity: activeDirection ? 0 : 1,
        transition: isDragging
          ? "none"
          : "transform 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease-out",
      }
    : {
        transform: "scale(0.95) translate3d(0, 12px, 0)",
        opacity: 0.92,
        transition: "transform 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease",
      };

  return (
    <div
      style={cardStyle}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      className={`absolute inset-0 rounded-3xl overflow-hidden bg-zinc-900 shadow-[0_14px_40px_-12px_rgba(0,0,0,0.28)] select-none touch-none ${
        isTop ? "z-20 cursor-grab active:cursor-grabbing" : "z-10 pointer-events-none"
      }`}
      aria-hidden={!isTop}
      data-testid={isTop ? "active-profile-card" : "next-profile-card"}
    >
      <ProfileAvatar
        src={profile.photo}
        name={profile.name}
        accentColor={profile.accentColor}
        className="w-full h-full"
      />

      {/* Bottom dark scrim for legible profile metadata */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-black/90 via-black/45 to-transparent" />

      {/* LIKE stamp */}
      {isTop && likeOpacity > 0.02 && (
        <div
          style={{ opacity: likeOpacity }}
          className="pointer-events-none absolute top-6 left-5 -rotate-12 rounded-xl border-[3px] border-emerald-400 bg-emerald-500/20 px-3.5 py-1 backdrop-blur-xs"
        >
          <span className="text-xl font-extrabold tracking-widest text-emerald-300">
            LIKE
          </span>
        </div>
      )}

      {/* NOPE stamp */}
      {isTop && passOpacity > 0.02 && (
        <div
          style={{ opacity: passOpacity }}
          className="pointer-events-none absolute top-6 right-5 rotate-12 rounded-xl border-[3px] border-rose-400 bg-rose-500/20 px-3.5 py-1 backdrop-blur-xs"
        >
          <span className="text-xl font-extrabold tracking-widest text-rose-300">
            PASS
          </span>
        </div>
      )}

      {/* Profile info overlay */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 p-5 text-white">
        <div className="flex items-baseline gap-2">
          <h2 className="text-2xl font-bold tracking-tight leading-tight">
            {profile.name}
          </h2>
          <span className="text-xl font-medium text-white/85">
            {profile.age}
          </span>
        </div>

        <div className="mt-1 flex items-center gap-1.5 text-xs font-medium text-white/80">
          <svg
            viewBox="0 0 20 20"
            fill="currentColor"
            className="h-3.5 w-3.5 shrink-0 text-rose-400"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M9.69 18.933l.003.001C9.89 19.02 10 19 10 19s.11.02.308-.066l.002-.001.006-.003.018-.008a5.741 5.741 0 00.281-.14c.186-.096.446-.24.757-.433.62-.384 1.445-.966 2.274-1.765C15.302 14.988 17 12.493 17 9A7 7 0 103 9c0 3.492 1.698 5.988 3.355 7.584a13.731 13.731 0 002.273 1.765 11.842 11.842 0 00.976.544l.062.029.018.008.006.003zM10 11.25a2.25 2.25 0 100-4.5 2.25 2.25 0 000 4.5z"
              clipRule="evenodd"
            />
          </svg>
          <span>{profile.location}</span>
        </div>

        <p className="mt-2.5 text-sm leading-snug text-white/90 line-clamp-2">
          {profile.bio}
        </p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {profile.interests.map((interest) => (
            <span
              key={interest}
              className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-white/95 backdrop-blur-xs"
            >
              {interest}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
