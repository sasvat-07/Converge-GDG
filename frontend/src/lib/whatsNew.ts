/** Release highlights shown once after an update (UX-23). Newest first. */
export interface Release {
  version: string;
  date: string;
  highlights: string[];
}

export const RELEASES: Release[] = [
  {
    version: "0.2.0",
    date: "2026-10",
    highlights: [
      "Sign in with your campus Microsoft account.",
      "Settings: edit your profile, replace your resume, fix the skills we found, and control privacy and notifications.",
      "Explore has search, filters and pages, and remembers them in the link so you can share a search.",
      "Press Ctrl+K (⌘K on Mac) to jump anywhere, or ? to see every keyboard shortcut.",
      "Your data, your call: download everything we hold about you, or delete your account, from Settings → Data.",
    ],
  },
];

export const LAST_SEEN_KEY = "converge-last-seen-version";
