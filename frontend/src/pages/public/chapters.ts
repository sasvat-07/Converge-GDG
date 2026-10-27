import { useEffect, useRef, useState } from "react";

export type Chapter = "hackathon" | "research" | "startup" | "open_source" | "charcoal" | "surface";

/**
 * The signature move: the fixed header takes the colours of the chapter beneath it. Only the
 * header changes; the page's fields never recolour mid-section.
 */
export function useChapterHeader<T extends HTMLElement>(initial: Chapter) {
  const header = useRef<T>(null);
  const [current, setCurrent] = useState<string>(initial);
  useEffect(() => {
    const el = header.current;
    if (!el) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const probe = el.getBoundingClientRect().height / 2;
      // The innermost field under the header wins (a FAQ band inside its section, for example).
      let chapter: string | undefined;
      for (const section of document.querySelectorAll<HTMLElement>("main [data-chapter], footer[data-chapter]")) {
        const r = section.getBoundingClientRect();
        if (r.top <= probe && r.bottom > probe) chapter = section.dataset.chapter;
      }
      if (chapter) setCurrent(chapter);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    // Route changes swap the sections under the header.
    const observer = new MutationObserver(onScroll);
    observer.observe(document.querySelector("main") ?? document.body, { childList: true, subtree: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  return [header, current] as const;
}

/** Adds `is-in` to every [data-reveal] (and to the element itself) once it enters, then stops watching. */
export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const targets = [root, ...root.querySelectorAll<HTMLElement>("[data-reveal], .blockmark")];
    if (!("IntersectionObserver" in window)) {
      targets.forEach((t) => t.classList.add("is-in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.05 },
    );
    targets.forEach((t) => io.observe(t));
    return () => io.disconnect();
  }, []);
  return ref;
}
