package dev.converge.api.profile;

import dev.converge.api.user.AuthProvider;
import dev.converge.api.user.ProfileVisibility;
import dev.converge.api.user.Role;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;

/** Request and response bodies for profile, settings and member endpoints. */
public final class ProfileDtos {

  private ProfileDtos() {}

  static final String URL_PATTERN = "^$|^https?://\\S+$";

  /** Compact reference to a member, used in lists (owner, teammates, requesters). */
  public record MemberRef(long userId, String name, String avatarColor) {}

  public record UserView(
      long id, String email, Role role, AuthProvider authProvider, Instant createdAt) {}

  public record ResumeFileView(String filename, int sizeBytes, Instant uploadedAt) {}

  public record ProfileView(
      long id,
      String name,
      String year,
      String department,
      String institution,
      Availability availability,
      String bio,
      String githubUrl,
      String linkedinUrl,
      String websiteUrl,
      String avatarColor,
      ParseStatus parseStatus,
      String parseError,
      Instant parsedAt,
      ResumeData resume,
      ResumeFileView resumeFile,
      Instant updatedAt) {}

  public record NotificationSettings(
      boolean invites, boolean joinRequests, boolean ratings, boolean projectUpdates) {}

  public record SettingsView(
      boolean openToCollaborate,
      ProfileVisibility profileVisibility,
      boolean showEmailToTeammates,
      boolean analyticsConsent,
      NotificationSettings notifications,
      boolean onboardingDismissed) {}

  public record MeResponse(UserView user, ProfileView profile, SettingsView settings) {}

  /**
   * PATCH semantics: a null field is left unchanged; an empty string clears it.
   */
  public record UpdateProfileRequest(
      @Size(max = 100) String name,
      @Size(max = 40) String year,
      @Size(max = 100) String department,
      @Size(max = 150) String institution,
      Availability availability,
      @Size(max = 500) String bio,
      @Size(max = 255) @Pattern(regexp = URL_PATTERN, message = "must be an http(s) URL") String githubUrl,
      @Size(max = 255) @Pattern(regexp = URL_PATTERN, message = "must be an http(s) URL") String linkedinUrl,
      @Size(max = 255) @Pattern(regexp = URL_PATTERN, message = "must be an http(s) URL") String websiteUrl,
      @Pattern(regexp = "^$|^[a-z]{3,20}$", message = "must be a palette name") String avatarColor) {}

  public record UpdateSkillsRequest(
      @Size(max = 40) List<@Size(max = 80) String> programmingLanguages,
      @Size(max = 40) List<@Size(max = 80) String> frameworksLibraries,
      @Size(max = 40) List<@Size(max = 80) String> toolsPlatforms,
      @Size(max = 40) List<@Size(max = 80) String> coreCsConcepts,
      @Size(max = 40) List<@Size(max = 80) String> domainSkills) {}

  public record UpdateNotificationSettings(
      Boolean invites, Boolean joinRequests, Boolean ratings, Boolean projectUpdates) {}

  /** PATCH semantics: null fields are left unchanged. */
  public record UpdateSettingsRequest(
      Boolean openToCollaborate,
      ProfileVisibility profileVisibility,
      Boolean showEmailToTeammates,
      Boolean analyticsConsent,
      UpdateNotificationSettings notifications,
      Boolean onboardingDismissed) {}

  public record DeleteAccountRequest(@jakarta.validation.constraints.NotBlank String confirmEmail) {}

  /** What another member sees on a profile page. Email is present only when allowed. */
  public record MemberProfileView(
      long userId,
      String name,
      String email,
      String year,
      String department,
      String institution,
      Availability availability,
      String bio,
      String githubUrl,
      String linkedinUrl,
      String websiteUrl,
      String avatarColor,
      ResumeData.Skills skills,
      String experienceLevel,
      ResumeData.Interests interests,
      long completedProjects,
      boolean openToCollaborate,
      boolean canViewResume) {}
}
