import { Save } from "lucide-react";
import { useState } from "react";
import { errorMessage } from "../../api/http";
import { useUpdateSkills } from "../../api/queries";
import type { ProfileView, UpdateSkillsRequest } from "../../api/types";
import { useToast } from "../../context/toast";
import { TagInput } from "../TagInput";

const GROUPS: { key: keyof UpdateSkillsRequest; label: string; placeholder: string }[] = [
  { key: "programmingLanguages", label: "Programming languages", placeholder: "Python, Java…" },
  { key: "frameworksLibraries", label: "Frameworks & libraries", placeholder: "React, Spring, PyTorch…" },
  { key: "toolsPlatforms", label: "Tools & platforms", placeholder: "Git, Docker, AWS…" },
  { key: "coreCsConcepts", label: "CS fundamentals", placeholder: "Algorithms, Networking…" },
  { key: "domainSkills", label: "Domain skills", placeholder: "Machine learning, UI design…" },
];

function fromProfile(profile: ProfileView): Required<UpdateSkillsRequest> {
  const skills = profile.resume?.skills;
  return {
    programmingLanguages: skills?.programmingLanguages ?? [],
    frameworksLibraries: skills?.frameworksLibraries ?? [],
    toolsPlatforms: skills?.toolsPlatforms ?? [],
    coreCsConcepts: skills?.coreCsConcepts ?? [],
    domainSkills: skills?.domainSkills ?? [],
  };
}

/** Edit the skills used for matching. Remount (key) it when the profile reloads. */
export function SkillsEditor({ profile, onSaved }: { profile: ProfileView; onSaved?: () => void }) {
  const [skills, setSkills] = useState(() => fromProfile(profile));
  const [dirty, setDirty] = useState(false);
  const save = useUpdateSkills();
  const { addToast } = useToast();

  const submit = () =>
    save.mutate(skills, {
      onSuccess: () => {
        setDirty(false);
        addToast("Skills saved. Matching will use them shortly.", "success");
        onSaved?.();
      },
      onError: (e) => addToast(errorMessage(e), "error"),
    });

  const total = Object.values(skills).reduce((n, list) => n + list.length, 0);

  return (
    <form
      className="skills-editor"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      {GROUPS.map((group) => (
        <div className="form-group" key={group.key}>
          <label className="form-label" htmlFor={`skills-${group.key}`}>
            {group.label}
          </label>
          <TagInput
            id={`skills-${group.key}`}
            value={skills[group.key]}
            onChange={(next) => {
              setSkills((s) => ({ ...s, [group.key]: next }));
              setDirty(true);
            }}
            placeholder={group.placeholder}
            max={40}
            maxLength={80}
          />
        </div>
      ))}
      <div className="action-row">
        <button type="submit" className="btn btn-primary" disabled={save.isPending || (!dirty && total > 0)}>
          <Save size={16} aria-hidden="true" /> {save.isPending ? "Saving…" : "Save skills"}
        </button>
        <span className="form-hint">Press Enter or comma after each skill.</span>
      </div>
    </form>
  );
}
