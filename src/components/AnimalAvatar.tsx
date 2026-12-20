import { avatarLabel, DEFAULT_AVATAR, isAvatarId, type AvatarId } from "@/lib/avatars";

type AnimalAvatarProps = {
  id?: string | null;
  className?: string;
  title?: string;
};

function Eyes({ cx1 = 24, cx2 = 40, cy = 30, r = 3.2 }: { cx1?: number; cx2?: number; cy?: number; r?: number }) {
  return (
    <>
      <circle cx={cx1} cy={cy} r={r + 2.4} fill="white" />
      <circle cx={cx2} cy={cy} r={r + 2.4} fill="white" />
      <circle cx={cx1 + 0.6} cy={cy + 0.4} r={r} fill="#1b0740" />
      <circle cx={cx2 + 0.6} cy={cy + 0.4} r={r} fill="#1b0740" />
      <circle cx={cx1 + 1.5} cy={cy - 0.6} r={1} fill="white" />
      <circle cx={cx2 + 1.5} cy={cy - 0.6} r={1} fill="white" />
    </>
  );
}

function AnimalDrawing({ id }: { id: AvatarId }) {
  if (id === "fox") {
    return (
      <>
        <circle cx="32" cy="34" r="30" fill="#f08a24" />
        <path d="M10 28 18 6l12 16Z" fill="#f08a24" />
        <path d="M54 28 46 6 34 22Z" fill="#f08a24" />
        <path d="M14 24 19 11l7 10Z" fill="#ffd7b0" />
        <path d="M50 24 45 11l-7 10Z" fill="#ffd7b0" />
        <ellipse cx="32" cy="42" rx="16" ry="13" fill="#fff4e8" />
        <Eyes />
        <ellipse cx="32" cy="40" rx="4.2" ry="3.2" fill="#1b0740" />
        <path d="M32 43v4" stroke="#1b0740" strokeWidth="1.6" strokeLinecap="round" />
      </>
    );
  }
  if (id === "cat") {
    return (
      <>
        <circle cx="32" cy="34" r="30" fill="#8d8f9b" />
        <path d="M12 28 18 8l12 16Z" fill="#8d8f9b" />
        <path d="M52 28 46 8 34 24Z" fill="#8d8f9b" />
        <path d="M16 24 19 13l6 9Z" fill="#f4b6c8" />
        <path d="M48 24 45 13l-6 9Z" fill="#f4b6c8" />
        <Eyes cy={31} />
        <ellipse cx="32" cy="40" rx="3.4" ry="2.6" fill="#f4b6c8" />
        <path d="M18 40h8M18 44h8M38 40h8M38 44h8" stroke="#1b0740" strokeWidth="1.3" strokeLinecap="round" />
      </>
    );
  }
  if (id === "dog") {
    return (
      <>
        <circle cx="32" cy="34" r="30" fill="#d9a15c" />
        <ellipse cx="12" cy="34" rx="8" ry="14" fill="#b57a3a" />
        <ellipse cx="52" cy="34" rx="8" ry="14" fill="#b57a3a" />
        <ellipse cx="32" cy="42" rx="15" ry="12" fill="#f3d7b0" />
        <Eyes />
        <ellipse cx="32" cy="40" rx="4.4" ry="3.3" fill="#1b0740" />
        <path d="M32 43c0 4 4 5 6 3" stroke="#1b0740" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      </>
    );
  }
  if (id === "owl") {
    return (
      <>
        <circle cx="32" cy="34" r="30" fill="#8a5a32" />
        <path d="M16 18 22 8l6 12Z" fill="#8a5a32" />
        <path d="M48 18 42 8l-6 12Z" fill="#8a5a32" />
        <circle cx="23" cy="32" r="11" fill="#f3e0b8" />
        <circle cx="41" cy="32" r="11" fill="#f3e0b8" />
        <Eyes cx1={23} cx2={41} cy={32} r={3.6} />
        <path d="M32 38 27 46h10Z" fill="#f0a202" />
      </>
    );
  }
  if (id === "frog") {
    return (
      <>
        <circle cx="32" cy="36" r="28" fill="#5fbf4a" />
        <circle cx="20" cy="18" r="10" fill="#5fbf4a" />
        <circle cx="44" cy="18" r="10" fill="#5fbf4a" />
        <Eyes cx1={20} cx2={44} cy={18} r={3.4} />
        <ellipse cx="32" cy="42" rx="14" ry="8" fill="#8ed67a" />
        <path d="M24 42c4 5 12 5 16 0" stroke="#1b0740" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      </>
    );
  }
  if (id === "panda") {
    return (
      <>
        <circle cx="32" cy="34" r="30" fill="#f4f4f4" />
        <circle cx="14" cy="16" r="9" fill="#1b0740" />
        <circle cx="50" cy="16" r="9" fill="#1b0740" />
        <ellipse cx="22" cy="32" rx="8" ry="9" fill="#1b0740" />
        <ellipse cx="42" cy="32" rx="8" ry="9" fill="#1b0740" />
        <Eyes cy={32} />
        <ellipse cx="32" cy="42" rx="4" ry="3" fill="#1b0740" />
      </>
    );
  }
  if (id === "lion") {
    return (
      <>
        <circle cx="32" cy="34" r="31" fill="#d9781f" />
        <circle cx="32" cy="34" r="22" fill="#f0b429" />
        <circle cx="16" cy="20" r="6" fill="#f0b429" />
        <circle cx="48" cy="20" r="6" fill="#f0b429" />
        <Eyes cy={32} />
        <ellipse cx="32" cy="41" rx="4" ry="3" fill="#1b0740" />
        <path d="M32 44c-3 4-8 3-8 3M32 44c3 4 8 3 8 3" stroke="#1b0740" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      </>
    );
  }
  if (id === "penguin") {
    return (
      <>
        <circle cx="32" cy="34" r="30" fill="#243044" />
        <ellipse cx="32" cy="40" rx="16" ry="18" fill="#f7f7f7" />
        <Eyes cy={28} />
        <path d="M32 34 24 40h16Z" fill="#f0a202" />
        <ellipse cx="18" cy="50" rx="6" ry="3" fill="#f0a202" />
        <ellipse cx="46" cy="50" rx="6" ry="3" fill="#f0a202" />
      </>
    );
  }
  if (id === "rabbit") {
    return (
      <>
        <ellipse cx="22" cy="16" rx="6" ry="14" fill="#efe6dc" />
        <ellipse cx="42" cy="16" rx="6" ry="14" fill="#efe6dc" />
        <ellipse cx="22" cy="17" rx="3" ry="9" fill="#f4b6c8" />
        <ellipse cx="42" cy="17" rx="3" ry="9" fill="#f4b6c8" />
        <circle cx="32" cy="38" r="24" fill="#efe6dc" />
        <Eyes cy={36} />
        <ellipse cx="32" cy="45" rx="3.4" ry="2.6" fill="#f4b6c8" />
      </>
    );
  }
  if (id === "bear") {
    return (
      <>
        <circle cx="32" cy="36" r="28" fill="#8b5a2b" />
        <circle cx="16" cy="16" r="9" fill="#8b5a2b" />
        <circle cx="48" cy="16" r="9" fill="#8b5a2b" />
        <circle cx="16" cy="16" r="4.5" fill="#c48a52" />
        <circle cx="48" cy="16" r="4.5" fill="#c48a52" />
        <ellipse cx="32" cy="44" rx="13" ry="10" fill="#c48a52" />
        <Eyes cy={32} />
        <ellipse cx="32" cy="42" rx="4.2" ry="3.2" fill="#1b0740" />
      </>
    );
  }
  if (id === "koala") {
    return (
      <>
        <circle cx="32" cy="36" r="26" fill="#9aa3ad" />
        <circle cx="14" cy="22" r="12" fill="#9aa3ad" />
        <circle cx="50" cy="22" r="12" fill="#9aa3ad" />
        <circle cx="14" cy="22" r="6" fill="#f4d6de" />
        <circle cx="50" cy="22" r="6" fill="#f4d6de" />
        <Eyes cy={34} />
        <ellipse cx="32" cy="44" rx="6" ry="5" fill="#1b0740" />
      </>
    );
  }
  return (
    <>
      <circle cx="32" cy="36" r="28" fill="#f4a0b5" />
      <path d="M16 22 20 10l8 12Z" fill="#f4a0b5" />
      <path d="M48 22 44 10l-8 12Z" fill="#f4a0b5" />
      <Eyes cy={32} />
      <ellipse cx="32" cy="44" rx="10" ry="7" fill="#ee7f9a" />
      <circle cx="28" cy="44" r="1.6" fill="#1b0740" />
      <circle cx="36" cy="44" r="1.6" fill="#1b0740" />
    </>
  );
}

export function AnimalAvatar({ id, className = "h-12 w-12", title }: AnimalAvatarProps) {
  const avatarId = id && isAvatarId(id) ? id : DEFAULT_AVATAR;
  return (
    <svg
      viewBox="0 0 64 64"
      className={`shrink-0 overflow-visible ${className}`}
      role="img"
      aria-label={title ?? avatarLabel(avatarId)}
    >
      <AnimalDrawing id={avatarId} />
    </svg>
  );
}
