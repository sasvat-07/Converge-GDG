import { describe, expect, it } from "vitest";
import { experienceFit, MATCHING, rank, skillMatch } from "./matching";

describe("matching (the landing page's cut of the matcher)", () => {
  it("publishes the matcher's own weights", () => {
    expect(MATCHING.alpha).toEqual({ hackathon: 0.65, research: 0.7, startup: 0.65, open_source: 0.6 });
    expect(MATCHING.capability.semantic + MATCHING.capability.skills + MATCHING.capability.experience).toBeCloseTo(1);
    expect(MATCHING.trust.rating + MATCHING.trust.reliability).toBeCloseTo(1);
  });

  it("scores skills as the share of required skills a person has, ignoring case", () => {
    expect(skillMatch(["React", "Python"], ["python", "Go"])).toEqual({ score: 0.5, matched: ["Python"], missing: ["React"] });
    expect(skillMatch([], ["Go"]).score).toBe(1);
  });

  it("prefers the experience each kind is tuned for, with partial credit one step away", () => {
    expect(experienceFit("research", "advanced")).toBe(1);
    expect(experienceFit("research", "beginner")).toBe(0.7);
    expect(experienceFit("hackathon", "advanced")).toBe(0.7);
  });

  it("ranks people by skills and experience, best first", () => {
    const people = [
      { name: "B", year: "", department: "", level: "beginner" as const, skills: ["Python"] },
      { name: "A", year: "", department: "", level: "advanced" as const, skills: ["Python", "Machine learning"] },
    ];
    const ranked = rank("research", ["Python", "Machine learning"], people);
    expect(ranked.map((r) => r.person.name)).toEqual(["A", "B"]);
    expect(ranked[0].fit).toBe(100);
    expect(ranked[1].missing).toEqual(["Machine learning"]);
  });
});
