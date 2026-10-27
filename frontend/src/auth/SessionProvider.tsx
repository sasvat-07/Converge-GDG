import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { meApi } from "../api/endpoints";
import { configureHttp, isApiError } from "../api/http";
import { queryKeys } from "../api/queries";
import type { AuthResponse } from "../api/types";
import { useToast } from "../context/toast";
import { storage } from "../lib/storage";
import { SessionContext, type SessionStatus } from "./session";

const TOKEN_KEY = "token";

/**
 * Holds the access token and the signed-in member. Only a 401 from the API ends the session;
 * network errors or a 500 while loading the profile show a retry screen instead of logging out.
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  const { addToast } = useToast();
  const [token, setToken] = useState<string | null>(() => storage.get(TOKEN_KEY));

  const signOut = useCallback(
    (reason?: "expired" | "deleted") => {
      storage.remove(TOKEN_KEY);
      setToken(null);
      client.clear();
      if (reason === "expired") addToast("Your session has ended. Please sign in again.", "info");
    },
    [client, addToast],
  );

  useEffect(() => {
    configureHttp({
      getToken: () => storage.get(TOKEN_KEY),
      onUnauthorized: () => signOut("expired"),
    });
  }, [signOut]);

  // Signing out in one tab signs out the others.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === TOKEN_KEY) setToken(event.newValue);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const meQuery = useQuery({
    queryKey: queryKeys.me,
    queryFn: meApi.get,
    enabled: token !== null,
    retry: (count, error) => !(isApiError(error) && error.status < 500) && count < 2,
    staleTime: 30_000,
  });

  const signIn = useCallback(
    (response: AuthResponse) => {
      storage.set(TOKEN_KEY, response.token);
      client.setQueryData(queryKeys.me, response.me);
      setToken(response.token);
    },
    [client],
  );

  let status: SessionStatus = "anonymous";
  if (token) {
    if (meQuery.data) status = "authenticated";
    else if (meQuery.isError) status = "error";
    else status = "loading";
  }

  const value = useMemo(
    () => ({
      status,
      token,
      me: token ? meQuery.data : undefined,
      isAdmin: meQuery.data?.user.role === "ADMIN",
      loadError: meQuery.error,
      signIn,
      signOut,
      retry: () => void meQuery.refetch(),
    }),
    [status, token, meQuery, signIn, signOut],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
