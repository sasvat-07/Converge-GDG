import { useMe } from "../../auth/session";
import { SettingsCard } from "../../components/SettingsCard";
import { ProfileForm } from "../../components/profile/ProfileForm";

export function ProfileSettings() {
  const me = useMe();
  return (
    <SettingsCard title="Profile" description="Shown on your profile page and to project owners looking for teammates.">
      <ProfileForm key={me.profile.updatedAt} profile={me.profile} />
    </SettingsCard>
  );
}
