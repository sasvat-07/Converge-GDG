package dev.converge.api.admin;

import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

/** Records sensitive actions (bulk resume export, role changes) for later review. */
@Service
public class AuditLog {

  public static final String RESUME_EXPORT = "RESUME_BULK_EXPORT";
  public static final String ADMIN_PROMOTED = "ADMIN_PROMOTED";
  public static final String ML_RESYNC = "ML_RESYNC";
  public static final String ACCOUNT_DELETED = "ACCOUNT_DELETED";

  private final AuditEntryRepository entries;
  private final JsonMapper mapper;

  public AuditLog(AuditEntryRepository entries, JsonMapper mapper) {
    this.entries = entries;
    this.mapper = mapper;
  }

  @Transactional(propagation = Propagation.REQUIRES_NEW)
  public void record(Long actorId, String action, Map<String, ?> details) {
    AuditEntry entry = new AuditEntry();
    entry.setActorId(actorId);
    entry.setAction(action);
    entry.setDetails(details == null ? null : mapper.writeValueAsString(details));
    entries.save(entry);
  }
}
