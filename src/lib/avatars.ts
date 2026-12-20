export const AVATARS = [
  { id: "fox", label: "Vos" },
  { id: "cat", label: "Kat" },
  { id: "dog", label: "Hond" },
  { id: "owl", label: "Uil" },
  { id: "frog", label: "Kikker" },
  { id: "panda", label: "Panda" },
  { id: "lion", label: "Leeuw" },
  { id: "penguin", label: "Pinguïn" },
  { id: "rabbit", label: "Konijn" },
  { id: "bear", label: "Beer" },
  { id: "koala", label: "Koala" },
  { id: "pig", label: "Varken" },
] as const;

export type AvatarId = (typeof AVATARS)[number]["id"];

export const DEFAULT_AVATAR: AvatarId = "fox";

export function isAvatarId(value: string): value is AvatarId {
  return AVATARS.some((avatar) => avatar.id === value);
}

export function parseAvatar(value: unknown): AvatarId {
  const id = String(value ?? "");
  if (!isAvatarId(id)) throw new Error("Kies een dier als avatar");
  return id;
}

export function avatarLabel(id: string) {
  return AVATARS.find((avatar) => avatar.id === id)?.label ?? "Dier";
}
