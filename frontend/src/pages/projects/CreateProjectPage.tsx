import { zodResolver } from "@hookform/resolvers/zod";
import { FolderPlus, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import { errorMessage } from "../../api/http";
import { useCreateProject, useTaxonomy } from "../../api/queries";
import type { ProjectType } from "../../api/types";
import { Field } from "../../components/Field";
import { PageHeader } from "../../components/PageHeader";
import { TagInput } from "../../components/TagInput";
import { UnsavedChangesGuard } from "../../components/UnsavedChangesGuard";
import { useToast } from "../../context/toast";
import { describedBy } from "../../lib/a11y";
import { applyServerErrors } from "../../lib/forms";
import { useDraft } from "../../lib/hooks";

const tags = z.array(z.string().min(1).max(60)).max(30);

const schema = z.object({
  title: z.string().trim().min(1, "Give your project a title").max(200),
  type: z.string().min(1, "Choose a type"),
  visibility: z.enum(["PUBLIC", "PRIVATE"]),
  description: z.string().trim().max(5000, "Keep the description under 5000 characters"),
  requiredSkills: tags.min(1, "Add at least one required skill"),
  preferredTechnologies: tags,
  domains: z.array(z.string().min(1).max(60)).max(10, "Up to 10 domains"),
  githubRepo: z
    .string()
    .trim()
    .max(255)
    .refine((v) => v === "" || /^https?:\/\/\S+$/.test(v), "Use a full link starting with https://"),
});
type ProjectForm = z.infer<typeof schema>;
const FIELDS = ["title", "type", "visibility", "description", "requiredSkills", "preferredTechnologies", "domains", "githubRepo"] as const;

const EMPTY: ProjectForm = {
  title: "",
  type: "SOFTWARE_DEVELOPMENT",
  visibility: "PUBLIC",
  description: "",
  requiredSkills: [],
  preferredTechnologies: [],
  domains: [],
  githubRepo: "",
};

export function CreateProjectPage() {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const { data: taxonomy } = useTaxonomy();
  const create = useCreateProject();
  const draft = useDraft<ProjectForm>("create-project");
  const [offerDraft, setOfferDraft] = useState(Boolean(draft.savedDraft?.title || draft.savedDraft?.description));

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ProjectForm>({ resolver: zodResolver(schema), defaultValues: EMPTY });

  // Persist edits as a draft (debounced inside useDraft). Untouched forms don't overwrite a saved draft.
  const values = useWatch({ control });
  const saveDraft = draft.save;
  useEffect(() => {
    if (isDirty) saveDraft(values as ProjectForm);
  }, [values, isDirty, saveDraft]);
  const descriptionLength = useWatch({ control, name: "description" }).length;
  const visibility = useWatch({ control, name: "visibility" });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const project = await create.mutateAsync({
        ...values,
        type: values.type as ProjectType,
        githubRepo: values.githubRepo || undefined,
        description: values.description || undefined,
      });
      reset(values);
      draft.clear();
      addToast("Project created", "success");
      navigate(`/projects/${project.id}`);
    } catch (error) {
      if (!applyServerErrors(error, setError, FIELDS)) addToast(errorMessage(error), "error");
    }
  });

  return (
    <div className="page-container page-container--narrow">
      <PageHeader
        title="New project"
        heading="Create a project"
        subtitle="Describe what you're building. The clearer the skills, the better the teammate suggestions."
        breadcrumbs={[{ label: "My projects", to: "/projects/mine" }]}
      />
      <UnsavedChangesGuard when={isDirty && !isSubmitting && !create.isSuccess} />

      {offerDraft && draft.savedDraft && (
        <div className="status-banner status-banner--info" role="status">
          <RotateCcw size={18} aria-hidden="true" />
          <div>You have an unfinished project draft{draft.savedDraft.title ? `: “${draft.savedDraft.title}”` : ""}.</div>
          <div className="status-banner-actions">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                reset({ ...EMPTY, ...draft.savedDraft });
                setOfferDraft(false);
              }}
            >
              Restore draft
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                draft.clear();
                setOfferDraft(false);
              }}
            >
              Discard
            </button>
          </div>
        </div>
      )}

      <form className="create-project-form" onSubmit={onSubmit} noValidate>
        <Field id="proj-title" label="Title" required error={errors.title?.message}>
          <input
            id="proj-title"
            className="form-input"
            placeholder="e.g. Campus lost-and-found app"
            aria-invalid={errors.title ? true : undefined}
            aria-describedby={describedBy("proj-title", undefined, errors.title)}
            {...register("title")}
          />
        </Field>

        <div className="form-grid-2">
          <Field id="proj-type" label="Type" required error={errors.type?.message}>
            <select id="proj-type" className="form-select" {...register("type")}>
              {taxonomy?.projectTypes.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </Field>
          <Field
            id="proj-visibility"
            label="Visibility"
            required
            hint={visibility === "PUBLIC" ? "Listed on Explore for everyone." : "Only your team and people you invite can see it."}
          >
            <select id="proj-visibility" className="form-select" aria-describedby="proj-visibility-hint" {...register("visibility")}>
              <option value="PUBLIC">Public</option>
              <option value="PRIVATE">Private</option>
            </select>
          </Field>
        </div>

        <Field
          id="proj-desc"
          label="Description"
          hint={`What are you building, what's the goal, and what kind of teammates are you looking for? (${descriptionLength}/5000)`}
          error={errors.description?.message}
        >
          <textarea
            id="proj-desc"
            className="form-textarea"
            rows={5}
            aria-describedby={describedBy("proj-desc", true, errors.description)}
            {...register("description")}
          />
        </Field>

        <Field id="proj-skills" label="Required skills" required hint="Press Enter or comma after each one." error={errors.requiredSkills?.message}>
          <Controller
            control={control}
            name="requiredSkills"
            render={({ field }) => (
              <TagInput
                id="proj-skills"
                value={field.value}
                onChange={field.onChange}
                placeholder="React, Python, UI design…"
                invalid={Boolean(errors.requiredSkills)}
                describedBy={describedBy("proj-skills", true, errors.requiredSkills)}
              />
            )}
          />
        </Field>

        <Field id="proj-tech" label="Preferred technologies" hint="Nice to have, not required.">
          <Controller
            control={control}
            name="preferredTechnologies"
            render={({ field }) => (
              <TagInput id="proj-tech" value={field.value} onChange={field.onChange} placeholder="Docker, Firebase…" describedBy="proj-tech-hint" />
            )}
          />
        </Field>

        <Field id="proj-domains" label="Domains" hint="The areas this project touches, e.g. Healthcare, Education." error={errors.domains?.message}>
          <Controller
            control={control}
            name="domains"
            render={({ field }) => (
              <TagInput id="proj-domains" value={field.value} onChange={field.onChange} max={10} placeholder="AI/ML, Sustainability…" describedBy="proj-domains-hint" />
            )}
          />
        </Field>

        <Field id="proj-github" label="GitHub repository" error={errors.githubRepo?.message}>
          <input
            id="proj-github"
            className="form-input"
            type="url"
            placeholder="https://github.com/you/project"
            aria-invalid={errors.githubRepo ? true : undefined}
            aria-describedby={describedBy("proj-github", undefined, errors.githubRepo)}
            {...register("githubRepo")}
          />
        </Field>

        <div className="action-row">
          <button className="btn btn-primary btn-lg" type="submit" disabled={isSubmitting}>
            {isSubmitting ? <span className="spinner spinner-inline" aria-hidden="true" /> : <FolderPlus size={18} aria-hidden="true" />}
            {isSubmitting ? "Creating…" : "Create project"}
          </button>
          <button className="btn btn-ghost btn-lg" type="button" onClick={() => navigate(-1)}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
