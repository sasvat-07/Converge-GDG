package dev.converge.api.project;

import dev.converge.api.common.ApiException;
import dev.converge.api.common.PageResponse;
import dev.converge.api.common.Strings;
import dev.converge.api.ml.MlClient;
import dev.converge.api.ml.MlSyncKind;
import dev.converge.api.ml.MlSyncService;
import dev.converge.api.profile.MemberDirectory;
import dev.converge.api.profile.Profile;
import dev.converge.api.profile.ProfileDtos.MemberRef;
import dev.converge.api.profile.ProfileRepository;
import dev.converge.api.profile.ResumeData;
import dev.converge.api.profile.ResumeJson;
import dev.converge.api.project.ProjectDtos.CreateProjectRequest;
import dev.converge.api.project.ProjectDtos.InviteRequest;
import dev.converge.api.project.ProjectDtos.ProjectDetail;
import dev.converge.api.project.ProjectDtos.ProjectSummary;
import dev.converge.api.project.ProjectDtos.Suggestion;
import dev.converge.api.project.ProjectDtos.TeamMemberView;
import dev.converge.api.project.ProjectDtos.ViewerRole;
import dev.converge.api.request.RequestDtos.RequestView;
import dev.converge.api.request.RequestService;
import dev.converge.api.request.RequestType;
import dev.converge.api.request.TeamRequest;
import dev.converge.api.request.TeamRequestRepository;
import dev.converge.api.user.User;
import dev.converge.api.user.UserRepository;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProjectService {

  private static final int TAG_LIMIT = 30;

  private final ProjectRepository projects;
  private final ProjectMemberRepository members;
  private final ProjectSearch search;
  private final TeamRequestRepository requests;
  private final RequestService requestService;
  private final UserRepository users;
  private final ProfileRepository profiles;
  private final MemberDirectory directory;
  private final ResumeJson resumeJson;
  private final MlSyncService mlSync;
  private final MlClient ml;
  private final ProjectAccess access;

  public ProjectService(
      ProjectRepository projects,
      ProjectMemberRepository members,
      ProjectSearch search,
      TeamRequestRepository requests,
      RequestService requestService,
      UserRepository users,
      ProfileRepository profiles,
      MemberDirectory directory,
      ResumeJson resumeJson,
      MlSyncService mlSync,
      MlClient ml,
      ProjectAccess access) {
    this.projects = projects;
    this.members = members;
    this.search = search;
    this.requests = requests;
    this.requestService = requestService;
    this.users = users;
    this.profiles = profiles;
    this.directory = directory;
    this.resumeJson = resumeJson;
    this.mlSync = mlSync;
    this.ml = ml;
    this.access = access;
  }

  // ------------------------------------------------------------------ create / read

  @Transactional
  public ProjectDetail create(long userId, CreateProjectRequest req) {
    User owner = users.getReferenceById(userId);
    Project p = new Project();
    p.setOwner(owner);
    p.setTitle(req.title().trim());
    p.setType(req.type());
    p.setVisibility(req.visibility());
    p.setDescription(Strings.trimToNull(req.description()));
    p.setGithubRepo(Strings.trimToNull(req.githubRepo()));
    p.setRequiredSkills(Strings.cleanTags(req.requiredSkills(), TAG_LIMIT, 60));
    p.setPreferredTechnologies(Strings.cleanTags(req.preferredTechnologies(), TAG_LIMIT, 60));
    p.setDomains(Strings.cleanTags(req.domains(), 10, 60));
    if (p.getRequiredSkills().isEmpty()) {
      throw ApiException.badRequest("skills_required", "Add at least one required skill");
    }
    projects.save(p);
    members.save(new ProjectMember(p, owner, MemberRole.OWNER));
    mlSync.enqueue(MlSyncKind.PROJECT_UPSERT, p.getId());
    return detail(p, userId);
  }

  @Transactional(readOnly = true)
  public ProjectDetail get(long viewerId, long projectId) {
    Project p = load(projectId);
    access.requireCanView(p, viewerId);
    return detail(p, viewerId);
  }

  @Transactional(readOnly = true)
  public PageResponse<ProjectSummary> explore(ProjectSearch.Criteria criteria, int page, int size) {
    ProjectSearch.Result result = search.search(criteria, page, size);
    return PageResponse.of(summaries(result.ids()), page, size, result.total());
  }

  @Transactional(readOnly = true)
  public PageResponse<ProjectSummary> mine(
      long userId, MemberRole role, ProjectStatus status, int page, int size) {
    Page<Project> result =
        projects.findForMember(
            userId, role, status, PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt")));
    List<ProjectSummary> content = summaries(result.getContent().stream().map(Project::getId).toList());
    return PageResponse.of(content, page, size, result.getTotalElements());
  }

  // ------------------------------------------------------------------ lifecycle

  /**
   * Marks a project completed and prompts every member to rate every other member once. Calling
   * it again is a no-op, so retries never duplicate prompts.
   */
  @Transactional
  public ProjectDetail complete(long userId, long projectId) {
    Project p = load(projectId);
    access.requireOwner(p, userId);
    if (p.getStatus() == ProjectStatus.COMPLETED) return detail(p, userId);
    if (p.getStatus() == ProjectStatus.ARCHIVED) {
      throw ApiException.conflict("project_archived", "Archived projects cannot be completed");
    }
    p.setStatus(ProjectStatus.COMPLETED);
    p.setCompletedAt(Instant.now());

    List<User> team =
        members.findAllByProjectIdOrderByJoinedAt(projectId).stream().map(ProjectMember::getUser).toList();
    for (User rater : team) {
      for (User ratee : team) {
        if (rater.getId().equals(ratee.getId())) continue;
        if (requests.existsByProjectIdAndTypeAndTargetIdAndRateeId(
            projectId, RequestType.RATING, rater.getId(), ratee.getId())) continue;
        TeamRequest prompt = new TeamRequest();
        prompt.setProject(p);
        prompt.setType(RequestType.RATING);
        prompt.setTarget(rater);
        prompt.setRatee(ratee);
        requests.save(prompt);
      }
    }
    // Completed-project counts feed every member's trust score.
    mlSync.enqueue(MlSyncKind.PROJECT_UPSERT, projectId);
    profiles
        .findAllByUserIdIn(team.stream().map(User::getId).toList())
        .forEach(profile -> mlSync.enqueue(MlSyncKind.RESUME_UPSERT, profile.getId()));
    return detail(p, userId);
  }

  // ------------------------------------------------------------------ team

  @Transactional
  public RequestView invite(long userId, long projectId, InviteRequest req) {
    Project p = load(projectId);
    access.requireOwner(p, userId);
    if (p.getStatus() != ProjectStatus.ACTIVE) {
      throw ApiException.conflict("project_not_active", "Only active projects can invite members");
    }
    User target = resolveInvitee(req);
    if (target.getId() == userId) {
      throw ApiException.badRequest("self_invite", "You are already on this project");
    }
    if (members.existsByProjectIdAndUserId(projectId, target.getId())) {
      throw ApiException.conflict("already_member", "This person is already on the team");
    }
    return requestService.createInvite(p, users.getReferenceById(userId), target, req.message());
  }

  private User resolveInvitee(InviteRequest req) {
    User target = null;
    if (req.userId() != null) {
      target = users.findById(req.userId()).orElse(null);
    } else if (!Strings.isBlank(req.email())) {
      target = users.findByEmail(Strings.normalizeEmail(req.email())).orElse(null);
    } else {
      throw ApiException.badRequest("invitee_required", "Choose who to invite");
    }
    if (target == null || target.isDisabled()) {
      throw ApiException.notFound("Member");
    }
    return target;
  }

  /**
   * Teammate suggestions from the ML service, excluding the owner, current members, people with a
   * pending invite, admins and disabled accounts.
   */
  @Transactional(readOnly = true)
  public List<Suggestion> suggestions(long userId, long projectId, int top) {
    Project p = load(projectId);
    access.requireOwner(p, userId);
    if (p.getStatus() != ProjectStatus.ACTIVE) {
      throw ApiException.conflict("project_not_active", "Suggestions are only available for active projects");
    }
    if (!ml.isEnabled()) {
      throw ApiException.unavailable("ml_unavailable", "Teammate suggestions are not configured");
    }
    List<MlClient.MlMatch> matches;
    try {
      matches = ml.match(projectId, Math.min(Math.max(top * 4, 20), 100));
    } catch (MlClient.MlException e) {
      if (e.status() != null && e.status().value() == 404) {
        throw new ApiException(
            HttpStatus.CONFLICT,
            "project_not_indexed",
            "This project is still being indexed for matching. Try again in a minute.");
      }
      throw ApiException.unavailable("ml_unavailable", "The matching service is unavailable right now");
    }

    Set<Long> excludedUsers = new HashSet<>(members.findUserIdsByProjectId(projectId));
    excludedUsers.addAll(requests.findPendingInviteeIds(projectId));

    Map<Long, Profile> byResumeId =
        profiles.findAllWithUserByIdIn(matches.stream().map(MlClient.MlMatch::resumeId).toList()).stream()
            .collect(Collectors.toMap(Profile::getId, Function.identity()));

    List<String> required = p.getRequiredSkills();
    List<Suggestion> out = new ArrayList<>();
    for (MlClient.MlMatch m : matches) {
      Profile candidate = byResumeId.get(m.resumeId());
      if (candidate == null) continue;
      User u = candidate.getUser();
      if (excludedUsers.contains(u.getId()) || u.isAdmin() || u.isDisabled()) continue;
      ResumeData resume = resumeJson.read(candidate.getParsedResume());
      Set<String> theirs =
          (resume == null ? List.<String>of() : resume.skillsOrEmpty().all())
              .stream().map(s -> s.toLowerCase(Locale.ROOT)).collect(Collectors.toSet());
      List<String> matched = required.stream().filter(s -> theirs.contains(s.toLowerCase(Locale.ROOT))).toList();
      List<String> missing = required.stream().filter(s -> !theirs.contains(s.toLowerCase(Locale.ROOT))).toList();
      out.add(
          new Suggestion(
              u.getId(),
              MemberDirectory.displayName(candidate),
              candidate.getAvatarColor(),
              candidate.getDepartment(),
              candidate.getInstitution(),
              candidate.getYear(),
              candidate.getAvailability(),
              m.finalScore(),
              m.capabilityScore(),
              m.trustScore(),
              m.ratingsCount() == 0,
              matched,
              missing));
      if (out.size() >= top) break;
    }
    return out;
  }

  // ------------------------------------------------------------------ mapping

  Project load(long projectId) {
    return projects.findWithOwnerById(projectId).orElseThrow(() -> ApiException.notFound("Project"));
  }

  private ProjectDetail detail(Project p, long viewerId) {
    List<ProjectMember> team = members.findAllByProjectIdOrderByJoinedAt(p.getId());
    Map<Long, Profile> memberProfiles =
        profiles.findAllByUserIdIn(team.stream().map(m -> m.getUser().getId()).toList()).stream()
            .collect(Collectors.toMap(pr -> pr.getUser().getId(), Function.identity()));
    List<TeamMemberView> memberViews =
        team.stream()
            .map(
                m -> {
                  Profile pr = memberProfiles.get(m.getUser().getId());
                  return new TeamMemberView(
                      m.getUser().getId(),
                      pr == null ? null : MemberDirectory.displayName(pr),
                      pr == null ? null : pr.getAvatarColor(),
                      pr == null ? null : pr.getDepartment(),
                      pr == null ? null : pr.getYear(),
                      m.getRole(),
                      m.getJoinedAt());
                })
            .toList();
    MemberRef owner = directory.refs(List.of(p.getOwner().getId())).get(p.getOwner().getId());
    return new ProjectDetail(
        p.getId(),
        p.getTitle(),
        p.getType(),
        p.getVisibility(),
        p.getStatus(),
        p.getDescription(),
        p.getRequiredSkills(),
        p.getPreferredTechnologies(),
        p.getDomains(),
        p.getGithubRepo(),
        owner,
        memberViews,
        viewerRole(p, viewerId, team),
        p.getCreatedAt(),
        p.getUpdatedAt(),
        p.getCompletedAt());
  }

  private ViewerRole viewerRole(Project p, long viewerId, List<ProjectMember> team) {
    if (p.isOwnedBy(viewerId)) return ViewerRole.OWNER;
    if (team.stream().anyMatch(m -> m.getUser().getId() == viewerId)) return ViewerRole.MEMBER;
    if (requests.hasPendingFor(p.getId(), viewerId)) return ViewerRole.INVITED;
    return ViewerRole.NONE;
  }

  private List<ProjectSummary> summaries(List<Long> orderedIds) {
    if (orderedIds.isEmpty()) return List.of();
    Map<Long, Project> byId =
        projects.findAllWithOwnerByIdIn(orderedIds).stream()
            .collect(Collectors.toMap(Project::getId, Function.identity()));
    Map<Long, Integer> counts = search.memberCounts(orderedIds);
    Map<Long, MemberRef> owners =
        directory.refs(byId.values().stream().map(pr -> pr.getOwner().getId()).distinct().toList());
    Map<Long, ProjectSummary> out = new LinkedHashMap<>();
    for (Long id : orderedIds) {
      Project p = byId.get(id);
      if (p == null) continue;
      out.put(
          id,
          new ProjectSummary(
              p.getId(),
              p.getTitle(),
              p.getType(),
              p.getVisibility(),
              p.getStatus(),
              p.getDescription(),
              p.getRequiredSkills(),
              p.getDomains(),
              owners.get(p.getOwner().getId()),
              counts.getOrDefault(id, 0),
              p.getCreatedAt()));
    }
    return new ArrayList<>(out.values());
  }
}
