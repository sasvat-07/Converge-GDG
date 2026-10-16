import { WifiOff } from "lucide-react";
import { useOnline } from "../lib/hooks";

export function OfflineBanner() {
  const online = useOnline();
  if (online) return null;
  return (
    <div className="offline-banner" role="status">
      <WifiOff size={16} aria-hidden="true" />
      You're offline. Changes can't be saved until your connection is back.
    </div>
  );
}
