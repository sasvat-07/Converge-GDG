import { useQueryClient } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { useEffect } from "react";
import { meApi } from "../../api/endpoints";
import { errorMessage } from "../../api/http";
import { queryKeys } from "../../api/queries";
import { useMe } from "../../auth/session";
import { ParseStatusBanner } from "../../components/ParseStatus";
import { SettingsCard } from "../../components/SettingsCard";
import { ResumeUploader } from "../../components/profile/ResumeUploader";
import { SkillsEditor } from "../../components/profile/SkillsEditor";
import { useToast } from "../../context/toast";

export function ResumeSettings() {
  const me = useMe();
  const client = useQueryClient();
  const { addToast } = useToast();
  const parsing = me.profile.parseStatus === "PENDING";

  useEffect(() => {
    if (!parsing) return;
    const id = setInterval(() => void client.invalidateQueries({ queryKey: queryKeys.me }), 3000);
    return () => clearInterval(id);
  }, [parsing, client]);

  return (
    <>
      <SettingsCard title="Resume" description="We read your resume to suggest you for projects. Only you, your teammates and people you have an invitation with can download it.">
        <ParseStatusBanner profile={me.profile} compact />
        <ResumeUploader profile={me.profile} />
        {me.profile.resumeFile && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => meApi.downloadResume().catch((e) => addToast(errorMessage(e), "error"))}
          >
            <Download size={14} aria-hidden="true" /> Download current resume
          </button>
        )}
      </SettingsCard>
      <SettingsCard title="Skills" description="These are what matching uses. Fix anything the AI got wrong, and add what it missed.">
        {parsing ? (
          <p className="form-hint">Your skills will appear here once we've read your resume.</p>
        ) : (
          <SkillsEditor key={me.profile.updatedAt} profile={me.profile} />
        )}
      </SettingsCard>
    </>
  );
}
