/** Palette keys accepted by the API (profile.avatarColor); each maps to a CSS class. */
export const AVATAR_COLORS = ["indigo", "blue", "teal", "green", "amber", "orange", "rose", "violet"] as const;
export type AvatarColor = (typeof AVATAR_COLORS)[number];

/** The member's chosen colour, or a stable one derived from their name. */
export function avatarColor(chosen: string | null | undefined, seed: string | null | undefined): AvatarColor {
  if (chosen && (AVATAR_COLORS as readonly string[]).includes(chosen)) return chosen as AvatarColor;
  const text = seed ?? "";
  let hash = 0;
  for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) | 0;
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}
