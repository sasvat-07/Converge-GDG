import { errorMessage } from "../../api/http";
import { useTaxonomy, useUpdateSettings } from "../../api/queries";
import type { ProfileVisibility, UpdateSettingsRequest } from "../../api/types";
import { setConsent, useConsent } from "../../auth/consent";
import { useMe } from "../../auth/session";
import { SettingsCard } from "../../components/SettingsCard";
import { Toggle } from "../../components/Toggle";
import { useToast } from "../../context/toast";

export function PrivacySettings() {
  const me = useMe();
  const update = useUpdateSettings();
  const { addToast } = useToast();
  const { data: taxonomy } = useTaxonomy();
  const consent = useConsent();
  const s = me.settings;
  const save = (patch: UpdateSettingsRequest) =>
    update.mutate(patch, {
      onSuccess: () => addToast("Privacy settings saved", "success"),
      onError: (e) => addToast(errorMessage(e), "error"),
    });

  return (
    <>
      <SettingsCard title="Profile visibility" description="Your resume file is never public: only you, your teammates and people you have an invitation with can download it.">
        <fieldset className="choice-group">
          <legend className="form-label">Who can see your profile page</legend>
          <div className="choice-options choice-options--stacked">
            {(taxonomy?.profileVisibility ?? []).map((o) => (
              <label key={o.value} className={`choice${s.profileVisibility === o.value ? " is-selected" : ""}`}>
                <input
                  type="radio"
                  name="profile-visibility"
                  value={o.value}
                  checked={s.profileVisibility === o.value}
                  onChange={() => save({ profileVisibility: o.value as ProfileVisibility })}
                />
                <span>{o.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <Toggle
          label="Show my e-mail to teammates"
          description="People you share a project or invitation with can see your e-mail address."
          checked={s.showEmailToTeammates}
          onChange={(v) => save({ showEmailToTeammates: v })}
          disabled={update.isPending}
        />
        <Toggle
          label="Open to collaborate"
          description="Show on your profile that you're looking for projects to join."
          checked={s.openToCollaborate}
          onChange={(v) => save({ openToCollaborate: v })}
          disabled={update.isPending}
        />
      </SettingsCard>
      <SettingsCard title="Usage analytics" description="Anonymous page-view and performance statistics help us improve Converge. Nothing is shared for advertising.">
        <Toggle
          label="Allow anonymous usage analytics"
          checked={consent === "granted"}
          onChange={(v) => {
            setConsent(v ? "granted" : "denied");
            save({ analyticsConsent: v });
          }}
        />
      </SettingsCard>
    </>
  );
}
