import { useOutletContext } from "react-router-dom";
import type { ProjectDetail } from "../../../api/types";

export interface ProjectOutletContext {
  project: ProjectDetail;
}

export function useProjectContext(): ProjectOutletContext {
  return useOutletContext<ProjectOutletContext>();
}
