import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { Outlet } from "react-router-dom";
import { useConsent } from "../auth/consent";
import { ConsentBanner } from "../components/ConsentBanner";

/** Wraps every route: usage analytics load only after the visitor has agreed. */
export function RootLayout() {
  const consent = useConsent();
  return (
    <>
      <Outlet />
      <ConsentBanner />
      {consent === "granted" && (
        <>
          <Analytics />
          <SpeedInsights />
        </>
      )}
    </>
  );
}
