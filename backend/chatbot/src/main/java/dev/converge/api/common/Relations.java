package dev.converge.api.common;

import dev.converge.api.project.ProjectMemberRepository;
import dev.converge.api.request.TeamRequestRepository;
import org.springframework.stereotype.Component;

/**
 * Whether two members are connected: they share a project, or one has a pending request
 * (invite / join request) with the other. Connected members may see each other's resume and,
 * depending on the owner's settings, e-mail and restricted profiles.
 */
@Component
public class Relations {

  private final ProjectMemberRepository members;
  private final TeamRequestRepository requests;

  public Relations(ProjectMemberRepository members, TeamRequestRepository requests) {
    this.members = members;
    this.requests = requests;
  }

  public boolean connected(long a, long b) {
    if (a == b) return true;
    return members.shareAnyProject(a, b) || requests.pendingBetween(a, b);
  }
}
