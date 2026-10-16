package dev.converge.api.request;

import dev.converge.api.project.Project;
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
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** An actionable notification. Rows keep their final status as history instead of being deleted. */
@Entity
@Table(name = "team_requests")
@Getter
@Setter
@NoArgsConstructor
public class TeamRequest {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "project_id", nullable = false)
  private Project project;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false, length = 20)
  private RequestType type;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false, length = 20)
  private RequestStatus status = RequestStatus.PENDING;

  /** Who created it; null for system-generated rating prompts. */
  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "requester_id")
  private User requester;

  /** Who has to act on it. */
  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "target_id", nullable = false)
  private User target;

  /** For RATING prompts: the teammate to be rated. */
  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "ratee_id")
  private User ratee;

  @Column(length = 500)
  private String message;

  @Column(name = "created_at", nullable = false, updatable = false)
  private Instant createdAt = Instant.now();

  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt = Instant.now();

  @PreUpdate
  void touch() {
    updatedAt = Instant.now();
  }
}
