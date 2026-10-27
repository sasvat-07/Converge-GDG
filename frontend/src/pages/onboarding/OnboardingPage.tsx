import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Check } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { queryKeys } from "../../api/queries";
import { useMe } from "../../auth/session";
import { ParseStatusBanner } from "../../components/ParseStatus";
import { PageHeader } from "../../components/PageHeader";
import { ProfileForm } from "../../components/profile/ProfileForm";
import { ResumeUploader } from "../../components/profile/ResumeUploader";
import { SkillsEditor } from "../../components/profile/SkillsEditor";

const STEPS = ["About you", "Your resume", "Your skills"] as const;

/** Three short steps after sign-up so new members are matchable before they reach the dashboard. */
export function OnboardingPage() {
  const me = useMe();
  const navigate = useNavigate();
  const client = useQueryClient();
  const [step, setStep] = useState(me.profile.name ? (me.profile.resumeFile ? 2 : 1) : 0);
  const parsing = me.profile.parseStatus === "PENDING";

  // While the resume is being read, poll so the result appears without a reload.
  useEffect(() => {
    if (!parsing) return;
    const id = setInterval(() => void client.invalidateQueries({ queryKey: queryKeys.me }), 3000);
    return () => clearInterval(id);
  }, [parsing, client]);

  return (
    <div className="page-container page-container--narrow">
      <PageHeader title="Set up your profile" subtitle="Three quick steps so the right projects can find you." />
      <ol className="stepper" aria-label="Progress">
        {STEPS.map((label, i) => (
          <li key={label} className={i < step ? "is-done" : i === step ? "is-current" : ""} aria-current={i === step ? "step" : undefined}>
            <span className="stepper-dot" aria-hidden="true">
              {i < step ? <Check size={14} /> : i + 1}
            </span>
            {label}
          </li>
        ))}
      </ol>

      <section className="card onboarding-card" aria-labelledby="onboarding-step">
        <h2 id="onboarding-step">{STEPS[step]}</h2>
        {step === 0 && <ProfileForm profile={me.profile} submitLabel="Save and continue" onSaved={() => setStep(1)} compact />}
        {step === 1 && (
          <>
            <p className="form-hint">
              We read your resume to find your skills, so you don't have to type them. You can edit everything
              afterwards.
            </p>
            <ResumeUploader profile={me.profile} />
            <ParseStatusBanner profile={me.profile} compact />
            <div className="action-row">
              <button type="button" className="btn btn-primary" onClick={() => setStep(2)} disabled={!me.profile.resumeFile}>
                Continue <ArrowRight size={16} aria-hidden="true" />
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setStep(2)}>
                Skip, I'll add skills by hand
              </button>
            </div>
          </>
        )}
        {step === 2 && (
          <>
            <ParseStatusBanner profile={me.profile} compact />
            {parsing ? (
              <p className="form-hint">Your skills will appear here as soon as we've read your resume.</p>
            ) : (
              <SkillsEditor key={me.profile.updatedAt} profile={me.profile} onSaved={() => navigate("/dashboard")} />
            )}
            <div className="action-row">
              <Link to="/dashboard" className="btn btn-secondary">
                Go to dashboard
              </Link>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
