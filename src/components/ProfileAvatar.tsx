"use client";

import { useState } from "react";

interface ProfileAvatarProps {
  src: string;
  name: string;
  accentColor: string;
  className?: string;
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function ProfileAvatar({
  src,
  name,
  accentColor,
  className = "",
}: ProfileAvatarProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex items-center justify-center select-none text-white font-semibold ${className}`}
        style={{
          background: `linear-gradient(135deg, ${accentColor} 0%, #18181b 100%)`,
        }}
        aria-label={name}
      >
        <span className="text-3xl tracking-tight">{getInitials(name)}</span>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={name}
      draggable={false}
      onError={() => setFailed(true)}
      className={`object-cover select-none ${className}`}
    />
  );
}
