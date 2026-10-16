import { useSyncExternalStore } from "react";
import { storage } from "../lib/storage";

/** Analytics consent: "granted" / "denied", or null when the visitor hasn't chosen yet. */
export type Consent = "granted" | "denied" | null;

const KEY = "converge-analytics-consent";
const listeners = new Set<() => void>();

export function getConsent(): Consent {
  const value = storage.get(KEY);
  return value === "granted" || value === "denied" ? value : null;
}

export function setConsent(value: Exclude<Consent, null>) {
  storage.set(KEY, value);
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useConsent(): Consent {
  return useSyncExternalStore(subscribe, getConsent, () => null);
}
