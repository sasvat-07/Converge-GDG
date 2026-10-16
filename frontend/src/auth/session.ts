import { createContext, useContext } from "react";
import type { AuthResponse, MeResponse } from "../api/types";

export type SessionStatus = "anonymous" | "loading" | "authenticated" | "error";

export interface SessionValue {
  status: SessionStatus;
  token: string | null;
  me: MeResponse | undefined;
  isAdmin: boolean;
  /** Error loading /api/me that was not an auth failure (e.g. the API is down). */
  loadError: unknown;
  signIn: (response: AuthResponse) => void;
  signOut: (reason?: "expired" | "deleted") => void;
  retry: () => void;
}

export const SessionContext = createContext<SessionValue | null>(null);

export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error("useSession must be used inside <SessionProvider>");
  return value;
}

/** The signed-in member; only call below <RequireAuth>. */
export function useMe(): MeResponse {
  const { me } = useSession();
  if (!me) throw new Error("useMe used outside an authenticated route");
  return me;
}
