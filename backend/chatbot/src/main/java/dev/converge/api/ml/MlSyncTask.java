package dev.converge.api.ml;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Outbox row: "the ML service must learn about entity X". Rows are written in the same transaction
 * as the change and delivered by {@link MlSyncWorker} with exponential backoff, so the ML store
 * converges even if the ML service was down. The payload is built at delivery time from the
 * current database state, so a task always ships the latest data.
 */
@Entity
@Table(name = "ml_sync_tasks")
@Getter
@Setter
@NoArgsConstructor
public class MlSyncTask {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false, length = 30)
  private MlSyncKind kind;

  @Column(name = "entity_id", nullable = false)
  private Long entityId;

  @Column(nullable = false)
  private int attempts;

  @Column(name = "next_attempt_at", nullable = false)
  private Instant nextAttemptAt = Instant.now();

  @Column(name = "last_error", length = 1000)
  private String lastError;

  @Column(name = "created_at", nullable = false)
  private Instant createdAt = Instant.now();

  @Column(name = "processed_at")
  private Instant processedAt;
}
