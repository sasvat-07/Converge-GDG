import type { AuthResponse } from "../api/types";

/** Where to go after signing in: onboarding for new accounts, otherwise back where they were. */
export function nextPathAfterAuth(response: AuthResponse, from?: string): string {
  if (response.newAccount || response.me.profile.parseStatus === "NONE") return "/onboarding";
  return from && from !== "/login" && from !== "/register" ? from : "/dashboard";
}
