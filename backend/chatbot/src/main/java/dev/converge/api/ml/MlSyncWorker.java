package dev.converge.api.ml;

import dev.converge.api.config.ConvergeProperties;
import dev.converge.api.profile.ParseStatus;
import dev.converge.api.profile.Profile;
import dev.converge.api.profile.ProfileRepository;
import dev.converge.api.profile.ResumeJson;
import dev.converge.api.project.ProjectRepository;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

/** Delivers {@link MlSyncTask}s to the ML service with exponential backoff. */
@Component
public class MlSyncWorker {

  private static final Logger log = LoggerFactory.getLogger(MlSyncWorker.class);
  private static final int BATCH = 20;
  private static final Duration LEASE = Duration.ofMinutes(5);
  private static final Duration MAX_BACKOFF = Duration.ofHours(6);

  private final MlSyncTaskRepository tasks;
  private final MlClient ml;
  private final MlPayloadFactory payloads;
  private final ProfileRepository profiles;
  private final ProjectRepository projects;
  private final ResumeJson resumeJson;
  private final TransactionTemplate tx;
  private final int maxAttempts;

  public MlSyncWorker(
      MlSyncTaskRepository tasks,
      MlClient ml,
      MlPayloadFactory payloads,
      ProfileRepository profiles,
      ProjectRepository projects,
      ResumeJson resumeJson,
      TransactionTemplate tx,
      ConvergeProperties properties) {
    this.tasks = tasks;
    this.ml = ml;
    this.payloads = payloads;
    this.profiles = profiles;
    this.projects = projects;
    this.resumeJson = resumeJson;
    this.tx = tx;
    this.maxAttempts = properties.ml().maxSyncAttempts();
  }

  @Scheduled(
      initialDelayString = "${converge.ml.sync-interval:15s}",
      fixedDelayString = "${converge.ml.sync-interval:15s}")
  public void run() {
    if (!ml.isEnabled()) return;
    List<Long> claimed = claimBatch();
    for (Long taskId : claimed) {
      deliver(taskId);
    }
  }

  /** Locks due tasks and leases them, so another instance won't pick them up meanwhile. */
  List<Long> claimBatch() {
    return tx.execute(
        status -> {
          List<MlSyncTask> due = tasks.lockDue(BATCH);
          Instant leaseUntil = Instant.now().plus(LEASE);
          due.forEach(t -> t.setNextAttemptAt(leaseUntil));
          return due.stream().map(MlSyncTask::getId).toList();
        });
  }

  void deliver(long taskId) {
    MlSyncTask task = tasks.findById(taskId).orElse(null);
    if (task == null || task.getProcessedAt() != null) return;
    try {
      tx.executeWithoutResult(status -> send(task));
      tx.executeWithoutResult(
          status ->
              tasks
                  .findById(taskId)
                  .ifPresent(
                      t -> {
                        t.setProcessedAt(Instant.now());
                        t.setLastError(null);
                      }));
    } catch (RuntimeException e) {
      int attempts = task.getAttempts() + 1;
      Duration backoff = backoff(attempts);
      log.warn(
          "ML sync {} #{} failed (attempt {}): {}",
          task.getKind(),
          task.getEntityId(),
          attempts,
          e.getMessage());
      tx.executeWithoutResult(
          status ->
              tasks
                  .findById(taskId)
                  .ifPresent(
                      t -> {
                        t.setAttempts(attempts);
                        t.setLastError(truncate(e.getMessage()));
                        t.setNextAttemptAt(
                            attempts >= maxAttempts
                                ? Instant.now().plus(MAX_BACKOFF)
                                : Instant.now().plus(backoff));
                      }));
    }
  }

  private void send(MlSyncTask task) {
    long id = task.getEntityId();
    switch (task.getKind()) {
      case RESUME_UPSERT -> {
        Profile profile = profiles.findById(id).orElse(null);
        if (profile == null || profile.getParseStatus() != ParseStatus.PARSED) return;
        ml.upsertResume(
            id,
            profile.getUser().getId(),
            payloads.resume(profile, resumeJson.read(profile.getParsedResume())));
      }
      case PROJECT_UPSERT -> projects.findById(id).ifPresent(p -> ml.upsertProject(id, payloads.project(p)));
      case RESUME_DELETE -> ml.deleteResume(id);
      case PROJECT_DELETE -> ml.deleteProject(id);
    }
  }

  static Duration backoff(int attempts) {
    long seconds = (long) Math.min(30 * Math.pow(2, attempts - 1), MAX_BACKOFF.toSeconds());
    return Duration.ofSeconds(seconds);
  }

  private static String truncate(String s) {
    if (s == null) return null;
    return s.length() > 1000 ? s.substring(0, 1000) : s;
  }
}
