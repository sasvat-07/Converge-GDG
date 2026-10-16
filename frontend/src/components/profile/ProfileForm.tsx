import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { errorMessage } from "../../api/http";
import { useTaxonomy, useUpdateProfile } from "../../api/queries";
import type { ProfileView } from "../../api/types";
import { useToast } from "../../context/toast";
import { describedBy } from "../../lib/a11y";
import { AVATAR_COLORS, avatarColor } from "../../lib/avatar";
import { applyServerErrors } from "../../lib/forms";
import { YEARS_LIST } from "../../lib/options";
import { Avatar } from "../Avatar";
import { Field } from "../Field";
import { UnsavedChangesGuard } from "../UnsavedChangesGuard";

const url = z
  .string()
  .trim()
  .max(255)
  .refine((v) => v === "" || /^https?:\/\/\S+$/.test(v), "Start with https://");

const schema = z.object({
  name: z.string().trim().min(1, "Enter your name").max(100),
  year: z.string().max(40),
  department: z.string().trim().max(100),
  institution: z.string().trim().max(150),
  availability: z.enum(["LOW", "MEDIUM", "HIGH"]),
  bio: z.string().trim().max(500, "Keep it under 500 characters"),
  githubUrl: url,
  linkedinUrl: url,
  websiteUrl: url,
  avatarColor: z.string(),
});
type ProfileFormValues = z.infer<typeof schema>;
const FIELDS = ["name", "year", "department", "institution", "availability", "bio", "githubUrl", "linkedinUrl", "websiteUrl", "avatarColor"] as const;

function defaults(p: ProfileView): ProfileFormValues {
  return {
    name: p.name ?? "",
    year: p.year ?? "",
    department: p.department ?? "",
    institution: p.institution ?? "",
    availability: p.availability ?? "MEDIUM",
    bio: p.bio ?? "",
    githubUrl: p.githubUrl ?? "",
    linkedinUrl: p.linkedinUrl ?? "",
    websiteUrl: p.websiteUrl ?? "",
    avatarColor: p.avatarColor ?? "",
  };
}

interface ProfileFormProps {
  profile: ProfileView;
  submitLabel?: string;
  onSaved?: () => void;
  /** Onboarding shows only the essentials. */
  compact?: boolean;
}

export function ProfileForm({ profile, submitLabel = "Save profile", onSaved, compact = false }: ProfileFormProps) {
  const update = useUpdateProfile();
  const { addToast } = useToast();
  const { data: taxonomy } = useTaxonomy();
  const {
    register,
    handleSubmit,
    setError,
    reset,
    control,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ProfileFormValues>({ resolver: zodResolver(schema), defaultValues: defaults(profile) });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const saved = await update.mutateAsync(values);
      reset(defaults(saved));
      addToast("Profile saved", "success");
      onSaved?.();
    } catch (error) {
      if (!applyServerErrors(error, setError, FIELDS)) addToast(errorMessage(error), "error");
    }
  });

  const name = useWatch({ control, name: "name" });
  const chosenColor = useWatch({ control, name: "avatarColor" });
  const bioLength = useWatch({ control, name: "bio" })?.length ?? 0;

  const input = (id: string, field: (typeof FIELDS)[number], props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <input
      id={id}
      className="form-input"
      aria-invalid={errors[field] ? true : undefined}
      aria-describedby={describedBy(id, undefined, errors[field])}
      {...props}
      {...register(field)}
    />
  );

  return (
    <form className="settings-form" onSubmit={onSubmit} noValidate>
      {!compact && <UnsavedChangesGuard when={isDirty && !isSubmitting} />}
      <div className="form-row">
        <Field id="pf-name" label="Full name" required error={errors.name?.message}>
          {input("pf-name", "name", { autoComplete: "name" })}
        </Field>
        <Field id="pf-year" label="Year">
          <select id="pf-year" className="form-select" {...register("year")}>
            <option value="">Not set</option>
            {[...new Set([...YEARS_LIST, profile.year].filter(Boolean) as string[])].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <div className="form-row">
        <Field id="pf-dept" label="Department" error={errors.department?.message}>
          {input("pf-dept", "department")}
        </Field>
        <Field id="pf-inst" label="Institution" error={errors.institution?.message}>
          {input("pf-inst", "institution", { autoComplete: "organization" })}
        </Field>
      </div>
      <Field id="pf-availability" label="Availability" hint="How much time you can usually give a project.">
        <select id="pf-availability" className="form-select" aria-describedby="pf-availability-hint" {...register("availability")}>
          {(taxonomy?.availability ?? []).map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </Field>

      {!compact && (
        <>
          <Field id="pf-bio" label="About you" hint={`${bioLength}/500`} error={errors.bio?.message}>
            <textarea
              id="pf-bio"
              className="form-textarea"
              rows={3}
              aria-invalid={errors.bio ? true : undefined}
              aria-describedby={describedBy("pf-bio", true, errors.bio)}
              {...register("bio")}
            />
          </Field>
          <div className="form-row form-row--3">
            <Field id="pf-github" label="GitHub" error={errors.githubUrl?.message}>
              {input("pf-github", "githubUrl", { type: "url", placeholder: "https://github.com/you" })}
            </Field>
            <Field id="pf-linkedin" label="LinkedIn" error={errors.linkedinUrl?.message}>
              {input("pf-linkedin", "linkedinUrl", { type: "url", placeholder: "https://linkedin.com/in/you" })}
            </Field>
            <Field id="pf-website" label="Website" error={errors.websiteUrl?.message}>
              {input("pf-website", "websiteUrl", { type: "url", placeholder: "https://…" })}
            </Field>
          </div>
          <fieldset className="form-group avatar-picker">
            <legend className="form-label">Avatar colour</legend>
            <div className="avatar-picker-options">
              <Avatar name={name} color={chosenColor || null} size="lg" />
              <label className="avatar-swatch">
                <input type="radio" value="" {...register("avatarColor")} />
                <span className={`avatar avatar--sm avatar--${avatarColor(null, name)}`} aria-hidden="true">
                  A
                </span>
                <span className="sr-only">Automatic</span>
              </label>
              {AVATAR_COLORS.map((c) => (
                <label key={c} className="avatar-swatch">
                  <input type="radio" value={c} {...register("avatarColor")} />
                  <span className={`avatar avatar--sm avatar--${c}`} aria-hidden="true" />
                  <span className="sr-only">{c}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </>
      )}

      <div className="action-row">
        <button type="submit" className="btn btn-primary" disabled={isSubmitting || (!isDirty && !compact)}>
          {isSubmitting && <span className="spinner spinner-inline" aria-hidden="true" />}
          {submitLabel}
        </button>
        {!compact && isDirty && (
          <button type="button" className="btn btn-ghost" onClick={() => reset(defaults(profile))}>
            Discard changes
          </button>
        )}
      </div>
    </form>
  );
}
