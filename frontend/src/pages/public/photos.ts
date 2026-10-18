import type { Kind } from "../../lib/matching";

export interface KindPhoto {
  kind: Kind;
  src: string;
  alt: string;
  width: number;
  height: number;
}

/**
 * Pictures of the world each kind of project lives in, from open collections (credited in the
 * footer from credits.ts). They show that world, never Converge's own members or events.
 */
export const KIND_PHOTOS: Record<Kind, KindPhoto> = {
  hackathon: { kind: "hackathon", src: "/landing/hackathon-night.webp", alt: "Teams at laptops under blue light during a night of a large hackathon", width: 1600, height: 1065 },
  research: { kind: "research", src: "/landing/research-whiteboard.webp", alt: "A research intern writing equations on a whiteboard", width: 1200, height: 866 },
  startup: { kind: "startup", src: "/landing/startup-pitch.webp", alt: "A founder pitching a startup to a seated audience", width: 1252, height: 872 },
  open_source: { kind: "open_source", src: "/landing/open-source-sprint.webp", alt: "People coding side by side at a volunteer hackathon", width: 1600, height: 1200 },
};
