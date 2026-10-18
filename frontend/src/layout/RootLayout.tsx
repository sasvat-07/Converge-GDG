import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { Outlet } from "react-router-dom";
import { useConsent } from "../auth/consent";

/**
 * Wraps every route: usage analytics load only after the visitor has agreed. The question is asked
 * inside the app (AppShell), so the public pages never load analytics and never cover a poster.
 */
export function RootLayout() {
  const consent = useConsent();
  return (
    <>
      <Outlet />
      {consent === "granted" && (
        <>
          <Analytics />
          <SpeedInsights />
        </>
      )}
    </>
  );
}
