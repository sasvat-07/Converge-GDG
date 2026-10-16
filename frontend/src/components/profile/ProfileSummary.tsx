import { Briefcase, Building2, Clock, Code, ExternalLink, GitBranch, Globe, GraduationCap, Lightbulb, Link2, Trophy } from "lucide-react";
import type { ReactNode } from "react";
import type { Availability, ResumeData } from "../../api/types";
import { Avatar } from "../Avatar";

export interface ProfileSummaryData {
  name: string | null;
  email?: string | null;
  year: string | null;
  department: string | null;
  institution: string | null;
  availability: Availability | null;
  bio: string | null;
  githubUrl: string | null;
  linkedinUrl: string | null;
  websiteUrl: string | null;
  avatarColor: string | null;
  resume: ResumeData | null;
  completedProjects?: number;
}

const AVAILABILITY: Record<Availability, { label: string; className: string }> = {
  HIGH: { label: "High availability", className: "badge-success" },
  MEDIUM: { label: "Medium availability", className: "badge-warning" },
  LOW: { label: "Low availability", className: "badge-neutral" },
};

function Section({ title, icon, children }: { title: string; icon: ReactNode; children: ReactNode }) {
  return (
    <section className="profile-section">
      <h2 className="section-title">
        {icon} {title}
      </h2>
      {children}
    </section>
  );
}

function TagGroup({ label, tags }: { label: string; tags?: string[] | null }) {
  if (!tags?.length) return null;
  return (
    <div className="profile-subsection">
      <span className="profile-subsection-label">{label}</span>
      <ul className="tag-list">
        {tags.map((t) => (
          <li key={t} className="tag">
            {t}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ListGroup({ label, items }: { label: string; items?: string[] | null }) {
  if (!items?.length) return null;
  return (
    <div className="profile-subsection">
      <span className="profile-subsection-label">{label}</span>
      <ul className="bullet-list">
        {items.map((h) => (
          <li key={h}>{h}</li>
        ))}
      </ul>
    </div>
  );
}

/** Everything we know about a member, for their own profile page and for others' views. */
export function ProfileSummary({ data, actions }: { data: ProfileSummaryData; actions?: ReactNode }) {
  const r = data.resume;
  const s = r?.skills;
  const links = [
    { url: data.githubUrl, label: "GitHub", icon: GitBranch },
    { url: data.linkedinUrl, label: "LinkedIn", icon: Link2 },
    { url: data.websiteUrl, label: "Website", icon: Globe },
  ].filter((l) => l.url);
  const hasSkills = s && [s.programmingLanguages, s.frameworksLibraries, s.toolsPlatforms, s.coreCsConcepts, s.domainSkills].some((g) => g?.length);

  return (
    <>
      <div className="profile-hero">
        <div className="profile-hero-banner" />
        <div className="profile-avatar-lg">
          <Avatar name={data.name} color={data.avatarColor} size="xl" />
        </div>
        <div className="profile-info">
          <h1 className="profile-name">{data.name ?? "Member"}</h1>
          {data.email && <p className="email">{data.email}</p>}
          {data.bio && <p className="profile-bio">{data.bio}</p>}
          <div className="profile-meta">
            {data.department && (
              <span className="profile-meta-item">
                <GraduationCap size={15} aria-hidden="true" />
                {data.department}
              </span>
            )}
            {data.year && (
              <span className="profile-meta-item">
                <Clock size={15} aria-hidden="true" />
                {data.year}
              </span>
            )}
            {data.institution && (
              <span className="profile-meta-item">
                <Building2 size={15} aria-hidden="true" />
                {data.institution}
              </span>
            )}
            {data.availability && (
              <span className={`badge ${AVAILABILITY[data.availability].className}`}>{AVAILABILITY[data.availability].label}</span>
            )}
            {r?.experienceLevel?.overall && <span className="badge badge-info">{r.experienceLevel.overall} level</span>}
            {data.completedProjects !== undefined && (
              <span className="badge badge-accent">
                {data.completedProjects} completed project{data.completedProjects === 1 ? "" : "s"}
              </span>
            )}
          </div>
          {links.length > 0 && (
            <div className="profile-links">
              {links.map(({ url, label, icon: Icon }) => (
                <a key={label} href={url!} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">
                  <Icon size={14} aria-hidden="true" /> {label} <ExternalLink size={12} aria-hidden="true" />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              ))}
            </div>
          )}
          {actions && <div className="profile-actions">{actions}</div>}
        </div>
      </div>

      <div className="profile-grid">
        {hasSkills && (
          <Section title="Skills" icon={<Code size={18} aria-hidden="true" />}>
            <TagGroup label="Languages" tags={s?.programmingLanguages} />
            <TagGroup label="Frameworks & libraries" tags={s?.frameworksLibraries} />
            <TagGroup label="Tools & platforms" tags={s?.toolsPlatforms} />
            <TagGroup label="CS fundamentals" tags={s?.coreCsConcepts} />
            <TagGroup label="Domain skills" tags={s?.domainSkills} />
          </Section>
        )}
        {r?.interests && (
          <Section title="Interests" icon={<Lightbulb size={18} aria-hidden="true" />}>
            <TagGroup label="Technical" tags={r.interests.technical} />
            <TagGroup label="Problem areas" tags={r.interests.problemDomains} />
            <TagGroup label="Learning goals" tags={r.interests.learningGoals} />
          </Section>
        )}
        {r?.projects && r.projects.length > 0 && (
          <Section title="Past projects" icon={<Briefcase size={18} aria-hidden="true" />}>
            <div className="stack">
              {r.projects
                .filter((p) => p !== null)
                .slice(0, 6)
                .map((p, i) => (
                <div key={`${p.title}-${i}`} className="inset-panel">
                  <p className="inset-panel-title">{p.title}</p>
                  {p.description && <p className="inset-panel-desc">{p.description}</p>}
                  {p.technologies && p.technologies.length > 0 && (
                    <ul className="tag-list inset-panel-tags">
                      {p.technologies.map((t) => (
                        <li key={t} className="tag">
                          {t}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </Section>
        )}
        {(r?.achievements || r?.openSource) && (
          <Section title="Achievements" icon={<Trophy size={18} aria-hidden="true" />}>
            <ListGroup label="Hackathons" items={r?.achievements?.hackathons} />
            <TagGroup label="Certifications" tags={r?.achievements?.certifications} />
            <ListGroup label="Awards" items={r?.achievements?.awards} />
            {r?.openSource?.experience && r.openSource.experience !== "none" && (
              <div className="profile-subsection">
                <span className="profile-subsection-label">Open source</span>
                <p>
                  {r.openSource.experience}
                  {r.openSource.contributions ? ` · ${r.openSource.contributions} contributions` : ""}
                </p>
                <TagGroup label="Technologies" tags={r.openSource.technologies} />
              </div>
            )}
          </Section>
        )}
      </div>
    </>
  );
}
