package dev.converge.api.request;

import dev.converge.api.common.ApiException;
import dev.converge.api.common.PageResponse;
import dev.converge.api.common.Strings;
import dev.converge.api.profile.MemberDirectory;
import dev.converge.api.profile.ProfileDtos.MemberRef;
import dev.converge.api.project.MemberRole;
import dev.converge.api.project.Project;
import dev.converge.api.project.ProjectMember;
import dev.converge.api.project.ProjectMemberRepository;
import dev.converge.api.project.ProjectStatus;
import dev.converge.api.request.RequestDtos.ProjectRef;
import dev.converge.api.request.RequestDtos.RequestSummary;
import dev.converge.api.request.RequestDtos.RequestView;
import dev.converge.api.user.User;
import dev.converge.api.user.UserSettings;
import dev.converge.api.user.UserSettingsRepository;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RequestService {

  private final TeamRequestRepository requests;
  private final ProjectMemberRepository members;
  private final MemberDirectory directory;
  private final UserSettingsRepository settings;

  public RequestService(
      TeamRequestRepository requests,
      ProjectMemberRepository members,
      MemberDirectory directory,
      UserSettingsRepository settings) {
    this.requests = requests;
    this.members = members;
    this.directory = directory;
    this.settings = settings;
  }

  @Transactional(readOnly = true)
  public PageResponse<RequestView> incoming(
      long userId, RequestStatus status, RequestType type, int page, int size) {
    Page<TeamRequest> result =
        requests.findIncoming(
            userId, status, type, PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt")));
    List<RequestView> views = views(result.getContent());
    return PageResponse.of(views, page, size, result.getTotalElements());
  }

  @Transactional(readOnly = true)
  public RequestSummary summary(long userId) {
    UserSettings prefs = settings.findById(userId).orElse(new UserSettings(userId));
    long invites = 0, joins = 0, ratings = 0;
    for (Object[] row : requests.countPendingByType(userId)) {
      long n = ((Number) row[1]).longValue();
      switch ((RequestType) row[0]) {
        case INVITE -> invites = prefs.isNotifyInvites() ? n : 0;
        case JOIN_REQUEST -> joins = prefs.isNotifyJoinRequests() ? n : 0;
        case RATING -> ratings = prefs.isNotifyRatings() ? n : 0;
      }
    }
    return new RequestSummary(invites, joins, ratings, invites + joins + ratings);
  }

  /** Every request the user sent or received (for the personal data export). */
  @Transactional(readOnly = true)
  public List<RequestView> allInvolving(long userId) {
    return views(requests.findAllByTargetIdOrRequesterId(userId, userId));
  }

  /** Creates an invite, or returns the pending one if it already exists. */
  @Transactional
  public RequestView createInvite(Project project, User requester, User target, String message) {
    TeamRequest existing =
        requests.findPending(project.getId(), target.getId(), RequestType.INVITE).orElse(null);
    if (existing != null) return views(List.of(existing)).get(0);
    TeamRequest invite = new TeamRequest();
    invite.setProject(project);
    invite.setType(RequestType.INVITE);
    invite.setRequester(requester);
    invite.setTarget(target);
    invite.setMessage(Strings.trimToNull(message));
    requests.save(invite);
    return views(List.of(invite)).get(0);
  }

  @Transactional
  public RequestView accept(long userId, long requestId) {
    TeamRequest r = pendingFor(userId, requestId);
    switch (r.getType()) {
      case INVITE -> join(r.getProject(), r.getTarget());
      case JOIN_REQUEST -> join(r.getProject(), r.getRequester());
      case RATING ->
          throw ApiException.conflict(
              "rating_requires_submission", "Rating prompts are completed by submitting a rating");
    }
    r.setStatus(RequestStatus.ACCEPTED);
    return views(List.of(r)).get(0);
  }

  /** Declining a rating prompt dismisses it. */
  @Transactional
  public RequestView decline(long userId, long requestId) {
    TeamRequest r = pendingFor(userId, requestId);
    r.setStatus(RequestStatus.DECLINED);
    return views(List.of(r)).get(0);
  }

  @Transactional
  public RequestView cancel(long userId, long requestId) {
    TeamRequest r =
        requests.findDetailedById(requestId).orElseThrow(() -> ApiException.notFound("Request"));
    if (r.getRequester() == null || r.getRequester().getId() != userId) {
      throw ApiException.notFound("Request");
    }
    if (r.getStatus() != RequestStatus.PENDING) {
      throw ApiException.conflict("request_not_pending", "This request was already answered");
    }
    r.setStatus(RequestStatus.CANCELLED);
    return views(List.of(r)).get(0);
  }

  private TeamRequest pendingFor(long userId, long requestId) {
    TeamRequest r =
        requests.findDetailedById(requestId).orElseThrow(() -> ApiException.notFound("Request"));
    // Someone else's request looks exactly like a missing one.
    if (r.getTarget().getId() != userId) throw ApiException.notFound("Request");
    if (r.getStatus() != RequestStatus.PENDING) {
      throw ApiException.conflict("request_not_pending", "This request was already answered");
    }
    return r;
  }

  private void join(Project project, User user) {
    if (project.getStatus() != ProjectStatus.ACTIVE) {
      throw ApiException.conflict("project_not_active", "This project is no longer recruiting");
    }
    if (!members.existsByProjectIdAndUserId(project.getId(), user.getId())) {
      members.save(new ProjectMember(project, user, MemberRole.MEMBER));
    }
  }

  private List<RequestView> views(List<TeamRequest> rows) {
    Set<Long> userIds = new HashSet<>();
    for (TeamRequest r : rows) {
      if (r.getRequester() != null) userIds.add(r.getRequester().getId());
      userIds.add(r.getTarget().getId());
      if (r.getRatee() != null) userIds.add(r.getRatee().getId());
    }
    Map<Long, MemberRef> refs = directory.refs(userIds);
    return rows.stream()
        .map(
            r ->
                new RequestView(
                    r.getId(),
                    r.getType(),
                    r.getStatus(),
                    new ProjectRef(r.getProject().getId(), r.getProject().getTitle(), r.getProject().getStatus()),
                    r.getRequester() == null ? null : refs.get(r.getRequester().getId()),
                    refs.get(r.getTarget().getId()),
                    r.getRatee() == null ? null : refs.get(r.getRatee().getId()),
                    r.getMessage(),
                    r.getCreatedAt(),
                    r.getUpdatedAt()))
        .toList();
  }
}
