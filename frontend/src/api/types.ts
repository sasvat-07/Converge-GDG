import type { components } from "./schema";

type Schemas = components["schemas"];

export type MeResponse = Schemas["MeResponse"];
export type UserView = Schemas["UserView"];
export type ProfileView = Schemas["ProfileView"];
export type SettingsView = Schemas["SettingsView"];
export type ResumeData = Schemas["ResumeData"];
export type Skills = Schemas["Skills"];
export type MemberRef = Schemas["MemberRef"];
export type MemberProfileView = Schemas["MemberProfileView"];
export type AuthResponse = Schemas["AuthResponse"];
export type AuthConfig = Schemas["AuthConfig"];
export type RegisterRequest = Schemas["RegisterRequest"];
export type UpdateProfileRequest = Schemas["UpdateProfileRequest"];
export type UpdateSkillsRequest = Schemas["UpdateSkillsRequest"];
export type UpdateSettingsRequest = Schemas["UpdateSettingsRequest"];
export type ProjectSummary = Schemas["ProjectSummary"];
export type ProjectDetail = Schemas["ProjectDetail"];
export type TeamMemberView = Schemas["TeamMemberView"];
export type CreateProjectRequest = Schemas["CreateProjectRequest"];
export type Suggestion = Schemas["Suggestion"];
export type RequestView = Schemas["RequestView"];
export type RequestSummary = Schemas["RequestSummary"];
export type Taxonomy = Schemas["Taxonomy"];
export type MlStatus = Schemas["MlStatus"];
export type AuditView = Schemas["AuditView"];

export type ProjectType = ProjectSummary["type"];
export type ProjectStatus = ProjectSummary["status"];
export type Visibility = ProjectSummary["visibility"];
export type Availability = NonNullable<ProfileView["availability"]>;
export type ParseStatus = ProfileView["parseStatus"];
export type RequestType = RequestView["type"];
export type RequestStatus = RequestView["status"];
export type ProfileVisibility = SettingsView["profileVisibility"];
export type ViewerRole = ProjectDetail["viewerRole"];

export interface Page<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}
