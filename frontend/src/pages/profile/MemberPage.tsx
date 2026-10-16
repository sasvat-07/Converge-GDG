import { Download, Lock } from "lucide-react";
import { Link, Navigate, useParams } from "react-router-dom";
import { membersApi } from "../../api/endpoints";
import { errorMessage, isApiError } from "../../api/http";
import { useMember } from "../../api/queries";
import type { MemberProfileView, ResumeData } from "../../api/types";
import { useMe } from "../../auth/session";
import { PageHeader } from "../../components/PageHeader";
import { ProfileSummary } from "../../components/profile/ProfileSummary";
import { DetailSkeleton } from "../../components/Skeleton";
import { EmptyState, ErrorState } from "../../components/States";
import { useToast } from "../../context/toast";

/** Members only expose skills, interests and level; shape them like a resume for the summary. */
function resumeFromMember(m: MemberProfileView): ResumeData {
  return {
    profile: null,
    skills: m.skills,
    experienceLevel: m.experienceLevel ? { overall: m.experienceLevel, byDomain: null } : null,
    projects: null,
    interests: m.interests,
    openSource: null,
    achievements: null,
  };
}

export function MemberPage() {
  const { userId } = useParams();
  const id = Number(userId);
  const me = useMe();
  const query = useMember(id);
  const { addToast } = useToast();

  if (id === me.user.id) return <Navigate to="/profile" replace />;
  if (query.isPending) return <DetailSkeleton />;
  if (query.isError) {
    if (isApiError(query.error) && query.error.status === 404) {
      return (
        <div className="page-container">
          <PageHeader title="Profile unavailable" />
          <EmptyState icon={<Lock />} title="This profile isn't available" action={<Link to="/explore" className="btn btn-secondary">Back to Explore</Link>}>
            The member may only share their profile with people they work with, or the account no longer exists.
          </EmptyState>
        </div>
      );
    }
    return (
      <div className="page-container">
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      </div>
    );
  }
  const m = query.data;
  return (
    <div className="page-container">
      <PageHeader title={m.name ?? "Member"} breadcrumbs={[{ label: "Members" }]} heading={<span className="sr-only">{m.name}</span>} />
      <ProfileSummary
        data={{ ...m, resume: resumeFromMember(m) }}
        actions={
          m.canViewResume ? (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => membersApi.downloadResume(m.userId).catch((e) => addToast(errorMessage(e), "error"))}
            >
              <Download size={14} aria-hidden="true" /> Download resume
            </button>
          ) : undefined
        }
      />
      {m.openToCollaborate && <p className="form-hint">{m.name ?? "This member"} is open to new collaborations.</p>}
    </div>
  );
}
