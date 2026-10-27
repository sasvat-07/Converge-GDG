import { apiDownload, apiFetch } from "./http";
import type {
  AuditView,
  AuthConfig,
  AuthResponse,
  CreateProjectRequest,
  MeResponse,
  MemberProfileView,
  MlStatus,
  Page,
  ProfileView,
  ProjectDetail,
  ProjectStatus,
  ProjectSummary,
  ProjectType,
  RegisterRequest,
  RequestStatus,
  RequestSummary,
  RequestType,
  RequestView,
  SettingsView,
  Suggestion,
  Taxonomy,
  UpdateProfileRequest,
  UpdateSettingsRequest,
  UpdateSkillsRequest,
} from "./types";

function query(params: Record<string, string | number | undefined | null>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

// ---------------------------------------------------------------- auth

export const authApi = {
  config: () => apiFetch<AuthConfig>("/auth/config"),
  login: (email: string, password: string) =>
    apiFetch<AuthResponse>("/auth/login", { method: "POST", json: { email, password } }),
  register: (body: RegisterRequest) =>
    apiFetch<AuthResponse>("/auth/register", { method: "POST", json: body }),
  microsoft: (idToken: string) =>
    apiFetch<AuthResponse>("/auth/microsoft", { method: "POST", json: { idToken } }),
};

// ---------------------------------------------------------------- me

export const meApi = {
  get: () => apiFetch<MeResponse>("/api/me"),
  updateProfile: (body: UpdateProfileRequest) =>
    apiFetch<ProfileView>("/api/me/profile", { method: "PATCH", json: body }),
  updateSkills: (body: UpdateSkillsRequest) =>
    apiFetch<ProfileView>("/api/me/skills", { method: "PUT", json: body }),
  uploadResume: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return apiFetch<ProfileView>("/api/me/resume", { method: "POST", body: form });
  },
  reparse: () => apiFetch<ProfileView>("/api/me/resume/reparse", { method: "POST" }),
  downloadResume: () => apiDownload("/api/me/resume", "resume.pdf"),
  updateSettings: (body: UpdateSettingsRequest) =>
    apiFetch<SettingsView>("/api/me/settings", { method: "PATCH", json: body }),
  exportData: () => apiDownload("/api/me/export", "converge-data.zip"),
  deleteAccount: (confirmEmail: string) =>
    apiFetch<void>("/api/me", { method: "DELETE", json: { confirmEmail } }),
};

// ---------------------------------------------------------------- members

export const membersApi = {
  get: (userId: number) => apiFetch<MemberProfileView>(`/api/users/${userId}`),
  downloadResume: (userId: number) => apiDownload(`/api/users/${userId}/resume`, "resume.pdf"),
};

// ---------------------------------------------------------------- projects

export type ExploreSort = "NEWEST" | "OLDEST" | "TITLE";

export interface ExploreParams {
  q?: string;
  type?: ProjectType;
  skill?: string;
  domain?: string;
  status?: ProjectStatus;
  sort?: ExploreSort;
  page?: number;
  size?: number;
}

export interface MineParams {
  role?: "OWNER" | "MEMBER";
  status?: ProjectStatus;
  page?: number;
  size?: number;
}

export const projectsApi = {
  explore: (params: ExploreParams) =>
    apiFetch<Page<ProjectSummary>>(`/api/projects/explore${query({ ...params })}`),
  mine: (params: MineParams) => apiFetch<Page<ProjectSummary>>(`/api/projects/mine${query({ ...params })}`),
  get: (id: number) => apiFetch<ProjectDetail>(`/api/projects/${id}`),
  create: (body: CreateProjectRequest) =>
    apiFetch<ProjectDetail>("/api/projects", { method: "POST", json: body }),
  complete: (id: number) => apiFetch<ProjectDetail>(`/api/projects/${id}/complete`, { method: "POST" }),
  invite: (id: number, invitee: { userId?: number; email?: string; message?: string }) =>
    apiFetch<RequestView>(`/api/projects/${id}/invites`, { method: "POST", json: invitee }),
  suggestions: (id: number, top = 6) =>
    apiFetch<Suggestion[]>(`/api/projects/${id}/suggestions${query({ top })}`),
};

// ---------------------------------------------------------------- requests

export interface IncomingParams {
  status?: RequestStatus;
  type?: RequestType;
  page?: number;
  size?: number;
}

export const requestsApi = {
  incoming: (params: IncomingParams) =>
    apiFetch<Page<RequestView>>(`/api/requests/incoming${query({ ...params })}`),
  summary: () => apiFetch<RequestSummary>("/api/requests/summary"),
  accept: (id: number) => apiFetch<RequestView>(`/api/requests/${id}/accept`, { method: "POST" }),
  decline: (id: number) => apiFetch<RequestView>(`/api/requests/${id}/decline`, { method: "POST" }),
};

// ---------------------------------------------------------------- meta & admin

export const metaApi = {
  taxonomy: () => apiFetch<Taxonomy>("/api/meta/taxonomy"),
};

export const adminApi = {
  exportResumes: () => apiDownload("/api/admin/resumes/export", "resumes.zip"),
  mlStatus: () => apiFetch<MlStatus>("/api/admin/ml/status"),
  resync: () => apiFetch<{ resumes: number; projects: number }>("/api/admin/ml/resync", { method: "POST" }),
  audit: () => apiFetch<AuditView[]>("/api/admin/audit"),
};
