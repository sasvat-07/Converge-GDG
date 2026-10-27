package dev.converge.api.request;

import dev.converge.api.profile.ProfileDtos.MemberRef;
import dev.converge.api.project.ProjectStatus;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.Instant;

public final class RequestDtos {

  private RequestDtos() {}

  public record ProjectRef(long id, String title, ProjectStatus status) {}

  public record RequestView(
      long id,
      RequestType type,
      RequestStatus status,
      ProjectRef project,
      @Schema(nullable = true) MemberRef requester,
      @Schema(nullable = true) MemberRef target,
      @Schema(nullable = true) MemberRef ratee,
      @Schema(nullable = true) String message,
      Instant createdAt,
      Instant updatedAt) {}

  /** Pending counts for the notification badge, honouring the member's notification settings. */
  public record RequestSummary(long invites, long joinRequests, long ratings, long total) {}
}
