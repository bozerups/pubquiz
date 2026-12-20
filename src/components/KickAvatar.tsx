"use client";

import { useState } from "react";
import { AnimalAvatar } from "@/components/AnimalAvatar";

type KickAvatarProps = {
  avatar?: string | null;
  name: string;
  className?: string;
  onKick: () => void;
};

function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 fill-white" aria-hidden>
      <path d="M9 3h6l1 2h4v2H4V5h4l1-2Zm1 6h2v9h-2V9Zm4 0h2v9h-2V9ZM7 9h2v9H7V9Zm-1 12h12l1-12H5l1 12Z" />
    </svg>
  );
}

export function KickAvatar({ avatar, name, className = "h-10 w-10", onKick }: KickAvatarProps) {
  const [hot, setHot] = useState(false);

  return (
    <button
      type="button"
      aria-label={`${name} kicken`}
      onClick={onKick}
      onMouseEnter={() => setHot(true)}
      onMouseLeave={() => setHot(false)}
      onFocus={() => setHot(true)}
      onBlur={() => setHot(false)}
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full ${className}`}
    >
      {hot ? (
        <span className="flex h-full w-full items-center justify-center rounded-full bg-[#e21b3c]">
          <TrashIcon />
        </span>
      ) : (
        <AnimalAvatar id={avatar} className={className} />
      )}
    </button>
  );
}
