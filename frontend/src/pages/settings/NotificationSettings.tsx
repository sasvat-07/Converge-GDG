import { errorMessage } from "../../api/http";
import { useUpdateSettings } from "../../api/queries";
import type { UpdateSettingsRequest } from "../../api/types";
import { useMe } from "../../auth/session";
import { SettingsCard } from "../../components/SettingsCard";
import { Toggle } from "../../components/Toggle";
import { useToast } from "../../context/toast";

/** Which events count towards the notification badge (SET-5). E-mail delivery isn't offered yet. */
export function NotificationSettings() {
  const me = useMe();
  const update = useUpdateSettings();
  const { addToast } = useToast();
  const n = me.settings.notifications;
  const save = (patch: NonNullable<UpdateSettingsRequest["notifications"]>) =>
    update.mutate({ notifications: patch }, { onError: (e) => addToast(errorMessage(e), "error") });

  return (
    <SettingsCard
      title="Notifications"
      description="Choose what shows up in your notification badge. Everything is still listed on the Notifications page."
    >
      <Toggle label="Team invitations" description="When a project owner invites you." checked={n.invites} onChange={(v) => save({ invites: v })} disabled={update.isPending} />
      <Toggle label="Join requests" description="When someone asks to join a project you own." checked={n.joinRequests} onChange={(v) => save({ joinRequests: v })} disabled={update.isPending} />
      <Toggle label="Rating prompts" description="Reminders to rate teammates after a project is completed." checked={n.ratings} onChange={(v) => save({ ratings: v })} disabled={update.isPending} />
      <Toggle label="Project updates" description="Changes to projects you're part of." checked={n.projectUpdates} onChange={(v) => save({ projectUpdates: v })} disabled={update.isPending} />
    </SettingsCard>
  );
}
