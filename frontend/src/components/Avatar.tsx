import { avatarColor } from "../lib/avatar";
import { initials } from "../lib/format";

interface AvatarProps {
  name: string | null | undefined;
  color?: string | null;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  /** Decorative avatars next to a visible name are hidden from screen readers. */
  decorative?: boolean;
}

/** One avatar everywhere: initials on a colour the member chose, or one derived from their name. */
export function Avatar({ name, color, size = "md", decorative = true }: AvatarProps) {
  return (
    <span
      className={`avatar avatar--${size} avatar--${avatarColor(color, name)}`}
      aria-hidden={decorative || undefined}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : (name ?? "Member")}
    >
      {initials(name)}
    </span>
  );
}
