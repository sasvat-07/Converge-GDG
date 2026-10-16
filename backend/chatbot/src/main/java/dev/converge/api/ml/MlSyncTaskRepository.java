package dev.converge.api.ml;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface MlSyncTaskRepository extends JpaRepository<MlSyncTask, Long> {

  /** Enqueue, or pull an already-pending task for the same entity forward. */
  @Modifying
  @Query(
      value =
          """
          insert into ml_sync_tasks (kind, entity_id) values (:kind, :entityId)
          on conflict (kind, entity_id) where processed_at is null
          do update set next_attempt_at = now(), attempts = 0, last_error = null
          """,
      nativeQuery = true)
  void enqueue(@Param("kind") String kind, @Param("entityId") long entityId);

  /** Lock a batch of due tasks so concurrent instances never deliver the same task twice. */
  @Query(
      value =
          """
          select * from ml_sync_tasks
          where processed_at is null and next_attempt_at <= now()
          order by next_attempt_at
          limit :limit
          for update skip locked
          """,
      nativeQuery = true)
  List<MlSyncTask> lockDue(@Param("limit") int limit);

  @Query("select count(t) from MlSyncTask t where t.processedAt is null")
  long countPending();

  @Query("select count(t) from MlSyncTask t where t.processedAt is null and t.attempts > 0")
  long countFailing();

  @Query(
      value =
          """
          select last_error from ml_sync_tasks
          where processed_at is null and last_error is not null
          order by next_attempt_at desc limit 1
          """,
      nativeQuery = true)
  String latestError();
}
