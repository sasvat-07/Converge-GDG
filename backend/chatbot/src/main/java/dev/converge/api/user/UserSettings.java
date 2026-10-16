package dev.converge.api.user;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Per-user privacy and notification preferences (Settings → Privacy / Notifications). */
@Entity
@Table(name = "user_settings")
@Getter
@Setter
@NoArgsConstructor
public class UserSettings {

  @Id
  @Column(name = "user_id")
  private Long userId;

  @Column(name = "open_to_collaborate", nullable = false)
  private boolean openToCollaborate;

  @Enumerated(EnumType.STRING)
  @Column(name = "profile_visibility", nullable = false, length = 20)
  private ProfileVisibility profileVisibility = ProfileVisibility.CAMPUS;

  @Column(name = "show_email_to_teammates", nullable = false)
  private boolean showEmailToTeammates = true;

  @Column(name = "analytics_consent", nullable = false)
  private boolean analyticsConsent;

  @Column(name = "notify_invites", nullable = false)
  private boolean notifyInvites = true;

  @Column(name = "notify_join_requests", nullable = false)
  private boolean notifyJoinRequests = true;

  @Column(name = "notify_ratings", nullable = false)
  private boolean notifyRatings = true;

  @Column(name = "notify_project_updates", nullable = false)
  private boolean notifyProjectUpdates = true;

  @Column(name = "onboarding_dismissed", nullable = false)
  private boolean onboardingDismissed;

  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt = Instant.now();

  public UserSettings(Long userId) {
    this.userId = userId;
  }
}
