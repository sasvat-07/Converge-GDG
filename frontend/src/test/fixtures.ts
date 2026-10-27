import type { MeResponse, ProfileView, ProjectSummary, RequestView, Taxonomy } from "../api/types";

export const API = "http://api.test";

export function profile(overrides: Partial<ProfileView> = {}): ProfileView {
  return {
    id: 1,
    name: "Ada Lovelace",
    year: "3rd Year",
    department: "Computer Science",
    institution: "SNU",
    availability: "HIGH",
    bio: null,
    githubUrl: null,
    linkedinUrl: null,
    websiteUrl: null,
    avatarColor: null,
    parseStatus: "PARSED",
    parseError: null,
    parsedAt: "2026-10-01T10:00:00Z",
    resume: {
      profile: null,
      skills: {
        programmingLanguages: ["Python"],
        frameworksLibraries: ["React"],
        toolsPlatforms: [],
        coreCsConcepts: [],
        domainSkills: [],
      },
      experienceLevel: null,
      projects: null,
      interests: null,
      openSource: null,
      achievements: null,
    },
    resumeFile: { filename: "cv.pdf", sizeBytes: 1000, uploadedAt: "2026-10-01T10:00:00Z" },
    updatedAt: "2026-10-01T10:00:00Z",
    ...overrides,
  };
}

export function me(overrides: { profile?: Partial<ProfileView>; role?: "USER" | "ADMIN" } = {}): MeResponse {
  return {
    user: { id: 1, email: "ada@campus.edu", role: overrides.role ?? "USER", authProvider: "PASSWORD", createdAt: "2026-09-01T00:00:00Z" },
    profile: profile(overrides.profile),
    settings: {
      openToCollaborate: false,
      profileVisibility: "CAMPUS",
      showEmailToTeammates: true,
      analyticsConsent: false,
      notifications: { invites: true, joinRequests: true, ratings: true, projectUpdates: true },
      onboardingDismissed: true,
    },
  };
}

export const taxonomy: Taxonomy = {
  projectTypes: [
    { value: "SOFTWARE_DEVELOPMENT", label: "Software Development", mlCategory: "hackathon" },
    { value: "RESEARCH", label: "Research", mlCategory: "research" },
  ],
  visibilities: [
    { value: "PUBLIC", label: "Public" },
    { value: "PRIVATE", label: "Private" },
  ],
  projectStatuses: [{ value: "ACTIVE", label: "Active" }],
  availability: [
    { value: "LOW", label: "Low" },
    { value: "MEDIUM", label: "Medium" },
    { value: "HIGH", label: "High" },
  ],
  profileVisibility: [
    { value: "CAMPUS", label: "Everyone on Converge" },
    { value: "TEAMMATES", label: "Only teammates" },
  ],
  requestTypes: [],
};

export function project(overrides: Partial<ProjectSummary> = {}): ProjectSummary {
  return {
    id: 10,
    title: "Campus Map",
    type: "SOFTWARE_DEVELOPMENT",
    visibility: "PUBLIC",
    status: "ACTIVE",
    description: "Indoor navigation",
    requiredSkills: ["React", "Python"],
    domains: [],
    owner: { userId: 2, name: "Grace Hopper", avatarColor: null },
    memberCount: 1,
    createdAt: "2026-10-01T10:00:00Z",
    ...overrides,
  };
}

export function invite(overrides: Partial<RequestView> = {}): RequestView {
  return {
    id: 100,
    type: "INVITE",
    status: "PENDING",
    project: { id: 10, title: "Campus Map", status: "ACTIVE" },
    requester: { userId: 2, name: "Grace Hopper", avatarColor: null },
    target: { userId: 1, name: "Ada Lovelace", avatarColor: null },
    ratee: null,
    message: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

export function page<T>(content: T[]) {
  return { content, page: 0, size: 20, totalElements: content.length, totalPages: 1 };
}
