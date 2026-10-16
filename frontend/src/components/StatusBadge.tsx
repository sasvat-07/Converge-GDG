import type { ProjectStatus } from "../api/types";

const STYLES: Record<ProjectStatus, { className: string; label: string }> = {
  ACTIVE: { className: "badge-success", label: "Active" },
  COMPLETED: { className: "badge-neutral", label: "Completed" },
  ARCHIVED: { className: "badge-warning", label: "Archived" },
};

export function StatusBadge({ status }: { status: ProjectStatus }) {
  const style = STYLES[status];
  return <span className={`badge ${style.className}`}>{style.label}</span>;
}
