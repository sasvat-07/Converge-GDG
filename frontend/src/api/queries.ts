import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import {
  adminApi,
  authApi,
  meApi,
  membersApi,
  metaApi,
  projectsApi,
  requestsApi,
  type ExploreParams,
  type IncomingParams,
  type MineParams,
} from "./endpoints";
import type {
  CreateProjectRequest,
  MeResponse,
  Page,
  ProfileView,
  RequestView,
  UpdateProfileRequest,
  UpdateSettingsRequest,
  UpdateSkillsRequest,
} from "./types";

export const queryKeys = {
  authConfig: ["auth-config"] as const,
  me: ["me"] as const,
  taxonomy: ["taxonomy"] as const,
  explore: (params: ExploreParams) => ["projects", "explore", params] as const,
  mine: (params: MineParams) => ["projects", "mine", params] as const,
  project: (id: number) => ["projects", "detail", id] as const,
  suggestions: (id: number) => ["projects", "suggestions", id] as const,
  incoming: (params: IncomingParams) => ["requests", "incoming", params] as const,
  requestSummary: ["requests", "summary"] as const,
  member: (userId: number) => ["members", userId] as const,
  mlStatus: ["admin", "ml-status"] as const,
  audit: ["admin", "audit"] as const,
};

// ---------------------------------------------------------------- reads

export const useAuthConfig = () =>
  useQuery({ queryKey: queryKeys.authConfig, queryFn: authApi.config, staleTime: 5 * 60_000 });

export const useTaxonomy = () =>
  useQuery({ queryKey: queryKeys.taxonomy, queryFn: metaApi.taxonomy, staleTime: Infinity });

export const useExplore = (params: ExploreParams) =>
  useQuery({
    queryKey: queryKeys.explore(params),
    queryFn: () => projectsApi.explore(params),
    placeholderData: keepPreviousData,
  });

export const useMyProjects = (params: MineParams) =>
  useQuery({
    queryKey: queryKeys.mine(params),
    queryFn: () => projectsApi.mine(params),
    placeholderData: keepPreviousData,
  });

export const useProject = (id: number) =>
  useQuery({ queryKey: queryKeys.project(id), queryFn: () => projectsApi.get(id), enabled: id > 0 });

export const useSuggestions = (id: number, enabled: boolean) =>
  useQuery({
    queryKey: queryKeys.suggestions(id),
    queryFn: () => projectsApi.suggestions(id),
    enabled,
    staleTime: 5 * 60_000,
    retry: false,
  });

export const useIncoming = (params: IncomingParams) =>
  useQuery({
    queryKey: queryKeys.incoming(params),
    queryFn: () => requestsApi.incoming(params),
    placeholderData: keepPreviousData,
  });

/** Badge counts, refreshed in the background so new invitations appear without a reload. */
export const useRequestSummary = (enabled = true) =>
  useQuery({
    queryKey: queryKeys.requestSummary,
    queryFn: requestsApi.summary,
    enabled,
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
  });

export const useMember = (userId: number) =>
  useQuery({ queryKey: queryKeys.member(userId), queryFn: () => membersApi.get(userId), retry: false });

export const useMlStatus = () => useQuery({ queryKey: queryKeys.mlStatus, queryFn: adminApi.mlStatus });

export const useAuditLog = () => useQuery({ queryKey: queryKeys.audit, queryFn: adminApi.audit });

// ---------------------------------------------------------------- writes

function setProfile(client: QueryClient, profile: ProfileView) {
  client.setQueryData<MeResponse>(queryKeys.me, (me) => (me ? { ...me, profile } : me));
}

export function useCreateProject() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateProjectRequest) => projectsApi.create(body),
    onSuccess: (project) => {
      client.setQueryData(queryKeys.project(project.id), project);
      void client.invalidateQueries({ queryKey: ["projects"] });
    },
  });
}

export function useCompleteProject(id: number) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => projectsApi.complete(id),
    onSuccess: (project) => {
      client.setQueryData(queryKeys.project(id), project);
      void client.invalidateQueries({ queryKey: ["projects"] });
      void client.invalidateQueries({ queryKey: ["requests"] });
    },
  });
}

export function useInvite(projectId: number) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (invitee: { userId?: number; email?: string; message?: string }) =>
      projectsApi.invite(projectId, invitee),
    onSuccess: () => void client.invalidateQueries({ queryKey: queryKeys.project(projectId) }),
  });
}

/**
 * Accept/decline a request. The card disappears from pending lists immediately and comes back if
 * the server refuses (optimistic update with rollback).
 */
export function useAnswerRequest() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, accept }: { id: number; accept: boolean }) =>
      accept ? requestsApi.accept(id) : requestsApi.decline(id),
    onMutate: async ({ id, accept }) => {
      await client.cancelQueries({ queryKey: ["requests", "incoming"] });
      const snapshots = client.getQueriesData<Page<RequestView>>({ queryKey: ["requests", "incoming"] });
      for (const [key, page] of snapshots) {
        if (!page) continue;
        client.setQueryData<Page<RequestView>>(key, {
          ...page,
          content: page.content.map((r) =>
            r.id === id ? { ...r, status: accept ? ("ACCEPTED" as const) : ("DECLINED" as const) } : r,
          ),
        });
      }
      return { snapshots };
    },
    onError: (_error, _vars, context) => {
      context?.snapshots.forEach(([key, page]) => client.setQueryData(key, page));
    },
    onSettled: () => {
      void client.invalidateQueries({ queryKey: ["requests"] });
      void client.invalidateQueries({ queryKey: ["projects"] });
    },
  });
}

export function useUpdateProfile() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateProfileRequest) => meApi.updateProfile(body),
    onSuccess: (profile) => setProfile(client, profile),
  });
}

export function useUpdateSkills() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateSkillsRequest) => meApi.updateSkills(body),
    onSuccess: (profile) => setProfile(client, profile),
  });
}

export function useUploadResume() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => meApi.uploadResume(file),
    onSuccess: (profile) => setProfile(client, profile),
  });
}

export function useReparseResume() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => meApi.reparse(),
    onSuccess: (profile) => setProfile(client, profile),
  });
}

export function useUpdateSettings() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateSettingsRequest) => meApi.updateSettings(body),
    onSuccess: (settings) => {
      client.setQueryData<MeResponse>(queryKeys.me, (me) => (me ? { ...me, settings } : me));
      void client.invalidateQueries({ queryKey: queryKeys.requestSummary });
    },
  });
}

export function useResync() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: adminApi.resync,
    onSuccess: () => void client.invalidateQueries({ queryKey: queryKeys.mlStatus }),
  });
}
