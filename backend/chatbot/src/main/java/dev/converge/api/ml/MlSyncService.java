package dev.converge.api.ml;

import java.util.Collection;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** Records that the ML store needs an update; joins the caller's transaction. */
@Service
public class MlSyncService {

  private final MlSyncTaskRepository tasks;

  public MlSyncService(MlSyncTaskRepository tasks) {
    this.tasks = tasks;
  }

  @Transactional(propagation = Propagation.REQUIRED)
  public void enqueue(MlSyncKind kind, long entityId) {
    tasks.enqueue(kind.name(), entityId);
  }

  @Transactional(propagation = Propagation.REQUIRED)
  public void enqueueAll(MlSyncKind kind, Collection<Long> entityIds) {
    entityIds.forEach(id -> tasks.enqueue(kind.name(), id));
  }
}
