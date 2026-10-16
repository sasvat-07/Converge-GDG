package dev.converge.api.project;

import dev.converge.api.profile.Availability;
import dev.converge.api.profile.ProfileDtos.MemberRef;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;

public final class ProjectDtos {

  private ProjectDtos() {}

  public record CreateProjectRequest(
      @NotBlank @Size(max = 200) String title,
      @NotNull ProjectType type,
      @NotNull Visibility visibility,
      @Size(max = 5000) String description,
      @NotEmpty(message = "add at least one required skill")
          @Size(max = 30)
          List<@NotBlank @Size(max = 60) String> requiredSkills,
      @Size(max = 30) List<@NotBlank @Size(max = 60) String> preferredTechnologies,
      @Size(max = 10) List<@NotBlank @Size(max = 60) String> domains,
      @Size(max = 255)
          @Pattern(regexp = "^$|^https?://\\S+$", message = "must be an http(s) URL")
          String githubRepo) {}

  /** Where the viewer stands relative to the project. */
  public enum ViewerRole {
    OWNER,
    MEMBER,
    INVITED,
    NONE
  }

  public record ProjectSummary(
      long id,
      String title,
      ProjectType type,
      Visibility visibility,
      ProjectStatus status,
      String description,
      List<String> requiredSkills,
      List<String> domains,
      MemberRef owner,
      int memberCount,
      Instant createdAt) {}

  public record TeamMemberView(
      long userId,
      String name,
      String avatarColor,
      String department,
      String year,
      MemberRole role,
      Instant joinedAt) {}

  public record ProjectDetail(
      long id,
      String title,
      ProjectType type,
      Visibility visibility,
      ProjectStatus status,
      String description,
      List<String> requiredSkills,
      List<String> preferredTechnologies,
      List<String> domains,
      String githubRepo,
      MemberRef owner,
      List<TeamMemberView> members,
      ViewerRole viewerRole,
      Instant createdAt,
      Instant updatedAt,
      Instant completedAt) {}

  public record InviteRequest(Long userId, @Size(max = 320) String email, @Size(max = 500) String message) {}

  public record Suggestion(
      long userId,
      String name,
      String avatarColor,
      String department,
      String institution,
      String year,
      Availability availability,
      double finalScore,
      double capabilityScore,
      double trustScore,
      boolean newMember,
      List<String> matchedSkills,
      List<String> missingSkills) {}

  public enum ExploreSort {
    NEWEST,
    OLDEST,
    TITLE
  }
}
