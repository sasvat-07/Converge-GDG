import type { CSSProperties } from "react";

/*
  The four things Converge hands you, built as the app's own interface (data-ui keeps its lines).
  People and projects are samples.
*/

const kindStyle = (bg: string, ink = "#ffffff") => ({ background: bg, color: ink }) as CSSProperties;

function SkillsSheet() {
  return (
    <div data-ui>
      <div className="ui-top">
        <div>
          <div className="ui-title">Aditi Rao</div>
          <div className="ui-meta">3rd year, Computer Science</div>
        </div>
        <span className="ui-chip ui-chip--status">Resume read</span>
      </div>
      {[
        ["Languages", ["Python", "TypeScript", "Java"]],
        ["Frameworks", ["React", "Django"]],
        ["Tools", ["Git", "Figma", "PostgreSQL"]],
        ["Interests", ["Accessibility", "Campus apps"]],
      ].map(([title, chips]) => (
        <div className="ui-group" key={title as string}>
          <h4>{title}</h4>
          <div className="ui-chips">
            {(chips as string[]).map((c) => (
              <span key={c} className="ui-chip">
                {c}
              </span>
            ))}
          </div>
        </div>
      ))}
      <div className="ui-group">
        <h4>Experience</h4>
        <div>Intermediate</div>
      </div>
      <div className="ui-actions">
        <span className="ui-btn">Edit skills</span>
        <span className="ui-btn ui-btn--quiet">Upload a new resume</span>
      </div>
    </div>
  );
}

const SUGGESTED = [
  { name: "Rohan Das", note: "3rd year, Computer Science", colour: "#1e4bd7", fit: 86, has: ["Django", "PostgreSQL"], needs: [] as string[] },
  { name: "Meera Nair", note: "2nd year, Design", colour: "#0c7866", fit: 74, has: ["React", "Figma"], needs: ["Django"] },
  { name: "Farhan Ali", note: "2nd year, Electronics", colour: "#d71e1e", fit: 69, has: ["Django"], needs: ["React"] },
];

function TeammatesSheet() {
  return (
    <div data-ui>
      <div className="ui-top">
        <div>
          <div className="ui-title">Campus Lost &amp; Found</div>
          <div className="ui-meta">Suggested teammates · needs React, Django, PostgreSQL</div>
        </div>
        <span className="ui-kind" style={kindStyle("#d71e1e")}>
          Hackathon
        </span>
      </div>
      {SUGGESTED.map((p) => (
        <div className="ui-person" key={p.name}>
          <span className="ui-avatar" style={{ background: p.colour }}>
            {p.name
              .split(" ")
              .map((w) => w[0])
              .join("")}
          </span>
          <div>
            <strong>{p.name}</strong> <span className="ui-meta">{p.note}</span>
            <div className="ui-chips" style={{ marginTop: "0.35rem" }}>
              {p.has.map((s) => (
                <span key={s} className="ui-chip">
                  Has {s}
                </span>
              ))}
              {p.needs.map((s) => (
                <span key={s} className="ui-chip ui-chip--missing">
                  No {s}
                </span>
              ))}
            </div>
            <div className="ui-bar">
              <span style={{ width: `${p.fit}%` }} />
            </div>
          </div>
          <span className="ui-fit">{p.fit}</span>
        </div>
      ))}
      <div className="ui-actions">
        <span className="ui-btn">Invite Rohan</span>
        <span className="ui-btn ui-btn--quiet">View profile</span>
      </div>
    </div>
  );
}

function InvitationSheet() {
  return (
    <div data-ui>
      <div className="ui-top">
        <div className="ui-title">Karthik Iyer invited you</div>
        <span className="ui-meta">2 hours ago</span>
      </div>
      <div className="ui-group">
        <h4>Study Group Finder</h4>
        <div className="ui-chips">
          <span className="ui-kind" style={kindStyle("#1e4bd7")}>
            Research
          </span>
          <span className="ui-chip">Python</span>
          <span className="ui-chip">Data analysis</span>
          <span className="ui-chip ui-chip--missing">Machine learning</span>
        </div>
        <blockquote>We are matching students into study groups by course and timetable. Your data work would help.</blockquote>
      </div>
      <div className="ui-group">
        <h4>Team</h4>
        <div>Karthik Iyer (owner), Sana Sheikh, Priya Varma</div>
      </div>
      <div className="ui-actions">
        <span className="ui-btn">Accept</span>
        <span className="ui-btn ui-btn--quiet">Decline</span>
      </div>
    </div>
  );
}

function FinishedSheet() {
  return (
    <div data-ui>
      <div className="ui-top">
        <div>
          <div className="ui-title">Mess Menu Ratings</div>
          <div className="ui-meta">Started in August · finished 12 October</div>
        </div>
        <span className="ui-chip ui-chip--status">Completed</span>
      </div>
      <div className="ui-group">
        <h4>Team</h4>
        {["Aditi Rao", "Arjun Reddy", "Ishita Menon", "Nikhil Bose"].map((n) => (
          <div key={n}>{n}</div>
        ))}
      </div>
      <div className="ui-group">
        <h4>What finishing does</h4>
        <div>
          Each member's track record now counts one more finished project, and each is asked to rate their
          teammates.
        </div>
      </div>
      <div className="ui-actions">
        <span className="ui-btn ui-btn--quiet">View project</span>
      </div>
    </div>
  );
}

export const OUTPUTS = [
  { name: "Your skills", note: "Upload your resume once. Converge reads your skills from it, and you correct anything it got wrong.", Sheet: SkillsSheet },
  { name: "Teammates", note: "Post a project and get people ranked by fit, each with the skills they have and the ones they lack.", Sheet: TeammatesSheet },
  { name: "An invitation", note: "Invite people by name or e-mail. They see the project, its kind and its team before saying yes.", Sheet: InvitationSheet },
  { name: "A finished project", note: "Mark it complete and every member's track record grows, which helps them on the next team.", Sheet: FinishedSheet },
] as const;
