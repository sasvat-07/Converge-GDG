import type { CSSProperties } from "react";
import { KIND_LABEL, KINDS } from "../../lib/matching";
import { KIND_PHOTOS } from "./photos";

/** The four kinds' pictures in one full-width band, each captioned in its colour. */
export function PhotoStrip({ label }: { label: string }) {
  return (
    <ul className="photo-strip" aria-label={label}>
      {KINDS.map((k, n) => {
        const p = KIND_PHOTOS[k];
        return (
          <li key={k} data-reveal style={{ "--i": n } as CSSProperties}>
            <figure className="tile tile--photo" data-kind={k}>
              <img src={p.src} alt={p.alt} width={p.width} height={p.height} loading="lazy" decoding="async" />
              <figcaption>{KIND_LABEL[k]}</figcaption>
            </figure>
          </li>
        );
      })}
    </ul>
  );
}
