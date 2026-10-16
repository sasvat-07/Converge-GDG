import { useCallback, useRef } from "react";
import { useSearchParams } from "react-router-dom";

/**
 * Reads and writes filter values in the URL query string, so a filtered view can be bookmarked or
 * shared and the back button works. Setting a value to "" or the default removes it from the URL.
 */
export function useUrlState<K extends string>(defaults: Record<K, string>) {
  const [params, setParams] = useSearchParams();
  const defaultsRef = useRef(defaults);
  const values = Object.fromEntries(
    (Object.keys(defaults) as K[]).map((key) => [key, params.get(key) ?? defaults[key]]),
  ) as Record<K, string>;

  const set = useCallback(
    (patch: Partial<Record<K, string>>, options: { resetPage?: boolean } = { resetPage: true }) => {
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          for (const [key, value] of Object.entries(patch) as [K, string][]) {
            if (!value || value === defaultsRef.current[key]) next.delete(key);
            else next.set(key, value);
          }
          if (options.resetPage && !("page" in patch)) next.delete("page");
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  return [values, set] as const;
}
