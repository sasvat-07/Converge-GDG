import { Download, Pencil, Target } from "lucide-react";
import { Link } from "react-router-dom";
import { meApi } from "../../api/endpoints";
import { errorMessage } from "../../api/http";
import { useMe } from "../../auth/session";
import { PageHeader } from "../../components/PageHeader";
import { ParseStatusBanner } from "../../components/ParseStatus";
import { ProfileSummary } from "../../components/profile/ProfileSummary";
import { EmptyState } from "../../components/States";
import { useToast } from "../../context/toast";

export function ProfilePage() {
  const me = useMe();
  const { addToast } = useToast();
  const p = me.profile;
  return (
    <div className="page-container">
      <PageHeader title="Your profile" subtitle="This is what others see, depending on your privacy settings." />
      {p.parseStatus !== "PARSED" && <ParseStatusBanner profile={p} />}
      <ProfileSummary
        data={{ ...p, email: me.user.email, resume: p.resume ?? null }}
        actions={
          <>
            <Link to="/settings/profile" className="btn btn-secondary btn-sm">
              <Pencil size={14} aria-hidden="true" /> Edit profile
            </Link>
            <Link to="/settings/resume" className="btn btn-secondary btn-sm">
              <Pencil size={14} aria-hidden="true" /> Edit skills
            </Link>
            {p.resumeFile && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => meApi.downloadResume().catch((e) => addToast(errorMessage(e), "error"))}
              >
                <Download size={14} aria-hidden="true" /> Download resume
              </button>
            )}
          </>
        }
      />
      {!p.resume && p.parseStatus === "NONE" && (
        <EmptyState icon={<Target />} title="No resume data yet">
          Upload your resume in Settings and we'll fill this in for you.
        </EmptyState>
      )}
    </div>
  );
}
