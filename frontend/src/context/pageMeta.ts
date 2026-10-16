import { createContext, useContext, useEffect } from "react";

export interface Crumb {
  label: string;
  to?: string;
}

export interface PageMeta {
  title: string;
  breadcrumbs?: Crumb[];
}

export interface PageMetaContextValue {
  meta: PageMeta;
  setMeta: (meta: PageMeta) => void;
}

export const PageMetaContext = createContext<PageMetaContextValue | null>(null);

/** Sets the document title and the top bar's breadcrumbs for the current page. */
export function usePageMeta(title: string, breadcrumbs?: Crumb[]) {
  const setMeta = useContext(PageMetaContext)?.setMeta;
  // Compare breadcrumbs by value so a new array literal each render doesn't re-run the effect.
  const crumbsKey = JSON.stringify(breadcrumbs ?? []);
  useEffect(() => {
    document.title = title ? `${title} · Converge` : "Converge";
    setMeta?.({ title, breadcrumbs: JSON.parse(crumbsKey) as Crumb[] });
  }, [title, crumbsKey, setMeta]);
}

export function usePageMetaValue(): PageMeta {
  return useContext(PageMetaContext)?.meta ?? { title: "" };
}
