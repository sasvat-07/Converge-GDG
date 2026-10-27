package dev.converge.api.project;

import dev.converge.api.auth.AuthenticatedUser;
import dev.converge.api.common.ApiException;
import dev.converge.api.common.CurrentUser;
import dev.converge.api.request.TeamRequestRepository;
import org.springframework.stereotype.Component;

/**
 * Authorization rules for projects. Private projects are visible only to members, people with a
 * pending request for the project, and admins; to everyone else they do not exist (404).
 */
@Component
public class ProjectAccess {

  private final ProjectMemberRepository members;
  private final TeamRequestRepository requests;

  public ProjectAccess(ProjectMemberRepository members, TeamRequestRepository requests) {
    this.members = members;
    this.requests = requests;
  }

  public boolean canView(Project project, long viewerId) {
    if (project.getVisibility() == Visibility.PUBLIC) return true;
    if (project.isOwnedBy(viewerId)) return true;
    if (members.existsByProjectIdAndUserId(project.getId(), viewerId)) return true;
    if (requests.hasPendingFor(project.getId(), viewerId)) return true;
    return isAdmin(viewerId);
  }

  public void requireCanView(Project project, long viewerId) {
    if (!canView(project, viewerId)) throw ApiException.notFound("Project");
  }

  public void requireOwner(Project project, long userId) {
    if (!project.isOwnedBy(userId)) {
      // Do not confirm that a private project exists to someone who cannot see it.
      if (!canView(project, userId)) throw ApiException.notFound("Project");
      throw ApiException.forbidden("Only the project owner can do this");
    }
  }

  private static boolean isAdmin(long viewerId) {
    try {
      AuthenticatedUser current = CurrentUser.get();
      return current.id() == viewerId && current.isAdmin();
    } catch (ApiException e) {
      return false;
    }
  }
}
