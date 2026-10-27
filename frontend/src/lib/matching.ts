import weights from "../../../contracts/matching-weights.json";

/**
 * The matcher's own numbers (contracts/matching-weights.json, checked against the Django
 * implementation by converge/tests/test_contracts.py), and a client-side cut of its formula for
 * the landing page's team builder. The real matcher also weighs meaning (embeddings of the resume
 * and the project) and track record; the builder leaves both out and says so.
 */
export const MATCHING = weights;

export const KINDS = ["hackathon", "research", "startup", "open_source"] as const;
export type Kind = (typeof KINDS)[number];
export const KIND_LABEL: Record<Kind, string> = {
  hackathon: "Hackathon",
  research: "Research",
  startup: "Startup",
  open_source: "Open source",
};

export type Level = "beginner" | "intermediate" | "advanced";

const LEVELS: Record<Level, number> = { beginner: 1, intermediate: 2, advanced: 3 };

export interface SkillMatch {
  score: number;
  matched: string[];
  missing: string[];
}

/** |required ∩ skills| / |required|, case-insensitive (score_skill_match). */
export function skillMatch(required: readonly string[], skills: readonly string[]): SkillMatch {
  const have = new Set(skills.map((s) => s.toLowerCase()));
  const matched = required.filter((r) => have.has(r.toLowerCase()));
  const missing = required.filter((r) => !have.has(r.toLowerCase()));
  return { score: required.length === 0 ? 1 : matched.length / required.length, matched, missing };
}

/** 1 for a preferred level, 0.7 one step away, 0.3 further (score_experience_alignment). */
export function experienceFit(kind: Kind, level: Level): number {
  const preferred = MATCHING.experiencePreference[kind] as Level[];
  if (preferred.includes(level)) return 1;
  const distance = Math.min(...preferred.map((p) => Math.abs(LEVELS[p] - LEVELS[level])));
  return distance === 1 ? 0.7 : 0.3;
}

export interface Candidate {
  name: string;
  year: string;
  department: string;
  level: Level;
  skills: string[];
}

export interface Ranked<T extends Candidate = Candidate> extends SkillMatch {
  person: T;
  /** 0–100, from the skills and experience parts of the capability score only. */
  fit: number;
}

/** Skills and experience, weighted as in the capability score and rescaled to 0–100. */
export function rank<T extends Candidate>(kind: Kind, required: readonly string[], people: readonly T[]): Ranked<T>[] {
  const { skills: ws, experience: we } = MATCHING.capability;
  return people
    .map((person) => {
      const s = skillMatch(required, person.skills);
      const fit = Math.round(((ws * s.score + we * experienceFit(kind, person.level)) / (ws + we)) * 100);
      return { ...s, person, fit };
    })
    .sort((a, b) => b.fit - a.fit || b.matched.length - a.matched.length || a.person.name.localeCompare(b.person.name));
}
