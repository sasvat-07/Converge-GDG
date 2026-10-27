import { CheckCircle2, Circle, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useMyProjects, useUpdateSettings } from "../../api/queries";
import type { MeResponse } from "../../api/types";

/** "Getting started" progress, derived from real data so it can't drift out of date (UX-24). */
export function OnboardingChecklist({ me }: { me: MeResponse }) {
  const projects = useMyProjects({ size: 1 });
  const dismiss = useUpdateSettings();
  if (me.settings.onboardingDismissed) return null;

  const skills = me.profile.resume?.skills;
  const hasSkills = Boolean(
    skills && Object.values(skills).some((group) => Array.isArray(group) && group.length > 0),
  );
  const items = [
    { done: Boolean(me.profile.name && me.profile.department), label: "Complete your profile", to: "/settings/profile" },
    { done: Boolean(me.profile.resumeFile), label: "Upload your resume", to: "/settings/resume" },
    { done: hasSkills, label: "Check your skills", to: "/settings/resume" },
    { done: (projects.data?.totalElements ?? 0) > 0, label: "Create or join a project", to: "/explore" },
    { done: me.settings.openToCollaborate, label: "Let others know you're open to collaborate", to: "/settings/privacy" },
  ];
  const done = items.filter((i) => i.done).length;
  if (done === items.length) return null;

  return (
    <section className="card checklist" aria-labelledby="checklist-title">
      <div className="checklist-header">
        <div>
          <h2 id="checklist-title">Getting started</h2>
          <p className="form-hint">
            {done} of {items.length} done
          </p>
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-icon"
          aria-label="Hide getting started checklist"
          onClick={() => dismiss.mutate({ onboardingDismissed: true })}
        >
          <X size={16} />
        </button>
      </div>
      <progress className="checklist-progress" max={items.length} value={done} aria-label="Setup progress" />
      <ul className="checklist-items">
        {items.map((item) => (
          <li key={item.label} className={item.done ? "is-done" : ""}>
            {item.done ? <CheckCircle2 size={18} aria-hidden="true" /> : <Circle size={18} aria-hidden="true" />}
            {item.done ? (
              <span>
                {item.label}
                <span className="sr-only"> (done)</span>
              </span>
            ) : (
              <Link to={item.to}>{item.label}</Link>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
