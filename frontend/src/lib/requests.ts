import type { RequestView } from "../api/types";

/** One-line description of a request for lists and popovers. */
export function requestTitle(r: RequestView): string {
  switch (r.type) {
    case "INVITE":
      return `${r.requester?.name ?? "Someone"} invited you to ${r.project.title}`;
    case "JOIN_REQUEST":
      return `${r.requester?.name ?? "Someone"} wants to join ${r.project.title}`;
    case "RATING":
      return `Rate ${r.ratee?.name ?? "a teammate"} on ${r.project.title}`;
  }
}
