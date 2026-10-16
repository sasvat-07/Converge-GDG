package dev.converge.api.project;

import dev.converge.api.common.ApiException;
import org.springframework.stereotype.Component;

/** Authorization rules for projects. */
@Component
public class ProjectAccess {

  public void requireCanView(Project project, long viewerId) {
    // Every signed-in member can read projects.
  }

  public void requireOwner(Project project, long userId) {
    if (!project.isOwnedBy(userId)) {
      throw ApiException.forbidden("Only the project owner can do this");
    }
  }
}
