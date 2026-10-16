import type { AuthConfig } from "../api/types";

/**
 * Opens the Microsoft sign-in popup and returns the ID token for the API to verify.
 * MSAL is loaded on demand so it never weighs down the main bundle.
 */
export async function signInWithMicrosoft(config: AuthConfig["microsoft"], loginHint?: string): Promise<string> {
  if (!config.enabled || !config.clientId) throw new Error("Microsoft sign-in is not available");
  const { PublicClientApplication, BrowserAuthError } = await import("@azure/msal-browser");
  const msal = new PublicClientApplication({
    auth: {
      clientId: config.clientId,
      authority: `https://login.microsoftonline.com/${config.tenantId ?? "organizations"}`,
      redirectUri: `${window.location.origin}/blank.html`,
    },
    cache: { cacheLocation: "sessionStorage" },
  });
  await msal.initialize();
  try {
    const result = await msal.loginPopup({
      scopes: ["openid", "profile", "email"],
      prompt: "select_account",
      loginHint,
    });
    return result.idToken;
  } catch (error) {
    if (error instanceof BrowserAuthError && error.errorCode === "user_cancelled") {
      throw new Error("Sign-in was cancelled");
    }
    if (error instanceof BrowserAuthError && error.errorCode === "popup_window_error") {
      throw new Error("Your browser blocked the sign-in window. Allow pop-ups for this site and try again.");
    }
    throw error;
  }
}
