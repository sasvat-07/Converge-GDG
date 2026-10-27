package dev.converge.api.profile;

import dev.converge.api.user.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/**
 * A member's profile. The id doubles as the {@code resume_id} the ML service keys embeddings on,
 * so it must stay stable for the life of the account.
 */
@Entity
@Table(name = "profiles")
@Getter
@Setter
@NoArgsConstructor
public class Profile {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @OneToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "user_id", nullable = false, unique = true)
  private User user;

  private String name;
  private String year;
  private String department;
  private String institution;

  @Enumerated(EnumType.STRING)
  @Column(length = 20)
  private Availability availability;

  @Column(length = 500)
  private String bio;

  @Column(name = "github_url")
  private String githubUrl;

  @Column(name = "linkedin_url")
  private String linkedinUrl;

  @Column(name = "website_url")
  private String websiteUrl;

  /** One of the palette keys the UI understands (e.g. "indigo"); null = derived from the name. */
  @Column(name = "avatar_color", length = 20)
  private String avatarColor;

  /** AI-parsed resume as JSON (see {@code ParsedResume}); null until a parse succeeds. */
  @JdbcTypeCode(SqlTypes.JSON)
  @Column(name = "parsed_resume", columnDefinition = "jsonb")
  private String parsedResume;

  @Enumerated(EnumType.STRING)
  @Column(name = "parse_status", nullable = false, length = 20)
  private ParseStatus parseStatus = ParseStatus.NONE;

  @Column(name = "parse_error", length = 500)
  private String parseError;

  @Column(name = "parsed_at")
  private Instant parsedAt;

  @Column(name = "created_at", nullable = false, updatable = false)
  private Instant createdAt = Instant.now();

  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt = Instant.now();

  public Profile(User user) {
    this.user = user;
  }

  @PreUpdate
  void touch() {
    updatedAt = Instant.now();
  }
}
