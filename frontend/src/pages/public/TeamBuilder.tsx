import { useMemo, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { KIND_LABEL, KINDS, MATCHING, rank, type Kind } from "../../lib/matching";
import { initials } from "../../lib/format";
import { useReveal } from "./chapters";
import { DEFAULT_SKILLS, SAMPLE_STUDENTS, SKILL_CHOICES } from "./sampleStudents";

const MAX_SKILLS = 5;
const SHOWN = 4;

const pct = (n: number) => Math.round(n * 100);

/**
 * The page's live element: pick a kind of project and what it needs, and see which of twelve
 * sample students the matcher's skills-and-experience part would put first. The field takes the
 * kind's colour.
 */
export function TeamBuilder() {
  const ref = useReveal<HTMLElement>();
  const [kind, setKind] = useState<Kind>("research");
  const [skills, setSkills] = useState<string[]>(DEFAULT_SKILLS.research);

  const ranked = useMemo(() => rank(kind, skills, SAMPLE_STUDENTS).slice(0, SHOWN), [kind, skills]);

  const chooseKind = (next: Kind) => {
    setKind(next);
    setSkills(DEFAULT_SKILLS[next]);
  };

  const toggleSkill = (skill: string) =>
    setSkills((current) => (current.includes(skill) ? current.filter((s) => s !== skill) : [...current, skill]));

  return (
    <section ref={ref} className="chapter builder" data-chapter={kind} aria-labelledby="builder-title" id="team-builder">
      <div className="builder-head">
        <h2 id="builder-title" data-reveal>
          <span className="soft">Pick a kind.</span>
          <span>See who fits.</span>
        </h2>
        <Link to="/register" className="poster-btn" data-reveal style={{ "--i": 1 } as CSSProperties}>
          Post a project
        </Link>
      </div>

      <div className="builder-body">
        <fieldset className="kind-tabs">
          <legend className="visually-hidden">Kind of project</legend>
          {KINDS.map((k) => (
            <label key={k} className="kind-tab">
              <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => chooseKind(k)} />
              <span>
                <b>{KIND_LABEL[k]}</b>
                <small>
                  fit {pct(MATCHING.alpha[k])} · record {100 - pct(MATCHING.alpha[k])}
                </small>
              </span>
            </label>
          ))}
        </fieldset>

        <div>
          <fieldset className="builder-skills">
            <legend>What does the project need? Choose up to {MAX_SKILLS}.</legend>
            <div className="skill-chips">
              {SKILL_CHOICES.map((skill) => {
                const on = skills.includes(skill);
                return (
                  <label key={skill} className="skill-chip">
                    <input
                      type="checkbox"
                      checked={on}
                      disabled={!on && skills.length >= MAX_SKILLS}
                      onChange={() => toggleSkill(skill)}
                    />
                    <span>{skill}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <p className="visually-hidden" aria-live="polite">
            {ranked.length > 0
              ? `Best fit for this ${KIND_LABEL[kind].toLowerCase()} project: ${ranked[0].person.name}, ${ranked[0].fit} out of 100.`
              : ""}
          </p>

          <p className="bands-caption">Best fit first, out of 100</p>
          <ol className="bands" key={`${kind}-${skills.join(",")}`} aria-label="Sample students, best fit first">
            {ranked.map((r, i) => (
              <li key={r.person.name} className="band" style={{ "--i": i } as CSSProperties}>
                <span className="band-fit" aria-label={`Fit ${r.fit} out of 100`}>
                  {r.fit}
                </span>
                <span>
                  <span className="band-name">{r.person.name}</span>
                  <span className="band-note" style={{ display: "block" }}>
                    {r.person.year}, {r.person.department} · {r.person.level}
                    {r.matched.length > 0 && ` · has ${r.matched.join(", ")}`}
                  </span>
                </span>
                <span className="band-side">
                  <span>{r.missing.length > 0 ? `Needs ${r.missing.join(", ")}` : "Has every skill"}</span>
                  <span className="band-avatar" aria-hidden="true">
                    {initials(r.person.name)}
                  </span>
                </span>
              </li>
            ))}
          </ol>

          <p className="builder-foot soft">
            Sample students, not real members. Converge's own suggestions also weigh how close a resume is to the
            project description ({pct(MATCHING.capability.semantic)}% of fit), and then blend fit with track record:
            for a {KIND_LABEL[kind].toLowerCase()} project, {pct(MATCHING.alpha[kind])}% fit and{" "}
            {100 - pct(MATCHING.alpha[kind])}% record.
          </p>
        </div>
      </div>
    </section>
  );
}
