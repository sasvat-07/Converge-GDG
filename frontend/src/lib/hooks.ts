import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { storage } from "./storage";

export function useDebouncedValue<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(id);
  }, [value, delayMs]);
  return debounced;
}

function subscribeOnline(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

export function useOnline(): boolean {
  return useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);
}

/**
 * A form draft persisted to localStorage so a refresh or accidental navigation doesn't lose work.
 * Returns the saved draft (if any) once, plus save/clear helpers.
 */
export function useDraft<T>(key: string) {
  const storageKey = `converge-draft:${key}`;
  const [initial] = useState<T | null>(() => {
    const raw = storage.get(storageKey);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  return useMemo(
    () => ({
      savedDraft: initial,
      save(value: T) {
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => storage.set(storageKey, JSON.stringify(value)), 500);
      },
      clear() {
        if (timer.current) clearTimeout(timer.current);
        storage.remove(storageKey);
      },
    }),
    [initial, storageKey],
  );
}

export interface Hotkey {
  /** e.g. "mod+k", "?", "n", or a two-key sequence "g d" */
  keys: string;
  handler: (event: KeyboardEvent) => void;
  /** Also fire while typing in an input (default false). */
  allowInInputs?: boolean;
}

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
}

/** Global keyboard shortcuts, including "g x" sequences. */
export function useHotkeys(hotkeys: Hotkey[]) {
  const latest = useRef(hotkeys);
  useEffect(() => {
    latest.current = hotkeys;
  });
  useEffect(() => {
    let pending: string | null = null;
    let pendingTimer: ReturnType<typeof setTimeout> | undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      const mod = event.metaKey || event.ctrlKey;
      for (const hotkey of latest.current) {
        const parts = hotkey.keys.toLowerCase().split(" ");
        if (!hotkey.allowInInputs && isTyping(event.target)) continue;
        if (parts.length === 2) {
          if (pending === parts[0] && key === parts[1] && !mod) {
            event.preventDefault();
            pending = null;
            hotkey.handler(event);
            return;
          }
          continue;
        }
        const combo = parts[0];
        const wantsMod = combo.startsWith("mod+");
        const target = wantsMod ? combo.slice(4) : combo;
        if (wantsMod === mod && !event.altKey && key === target) {
          event.preventDefault();
          hotkey.handler(event);
          return;
        }
      }
      if (!mod && !isTyping(event.target) && /^[a-z]$/.test(key)) {
        pending = key;
        clearTimeout(pendingTimer);
        pendingTimer = setTimeout(() => (pending = null), 1000);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      clearTimeout(pendingTimer);
    };
  }, []);
}
