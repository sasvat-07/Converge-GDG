package dev.converge.api.admin;

import dev.converge.api.common.CurrentUser;
import dev.converge.api.ml.MlClient;
import dev.converge.api.ml.MlSyncKind;
import dev.converge.api.ml.MlSyncService;
import dev.converge.api.ml.MlSyncTaskRepository;
import dev.converge.api.profile.ParseStatus;
import dev.converge.api.profile.ProfileRepository;
import dev.converge.api.profile.ResumeFile;
import dev.converge.api.profile.ResumeFileRepository;
import dev.converge.api.project.ProjectRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

@RestController
@RequestMapping("/api/admin")
@Tag(name = "Admin", description = "Admin-only operations (ROLE_ADMIN)")
public class AdminController {

  private final ResumeFileRepository files;
  private final ProfileRepository profiles;
  private final ProjectRepository projects;
  private final MlSyncTaskRepository syncTasks;
  private final MlSyncService mlSync;
  private final MlClient ml;
  private final TransactionTemplate tx;
  private final AuditLog audit;
  private final AuditEntryRepository auditEntries;

  public AdminController(
      ResumeFileRepository files,
      ProfileRepository profiles,
      ProjectRepository projects,
      MlSyncTaskRepository syncTasks,
      MlSyncService mlSync,
      MlClient ml,
      TransactionTemplate tx,
      AuditLog audit,
      AuditEntryRepository auditEntries) {
    this.files = files;
    this.profiles = profiles;
    this.projects = projects;
    this.syncTasks = syncTasks;
    this.mlSync = mlSync;
    this.ml = ml;
    this.tx = tx;
    this.audit = audit;
    this.auditEntries = auditEntries;
  }

  /**
   * Streams every resume into a ZIP, one file at a time, so memory use stays flat however many
   * resumes exist. Entries are prefixed with the profile id, so names never collide.
   */
  @GetMapping("/resumes/export")
  @Operation(summary = "Download all resume PDFs as a ZIP (streamed)")
  public ResponseEntity<StreamingResponseBody> exportResumes() {
    List<Long> ids = files.findAllProfileIds();
    audit.record(CurrentUser.id(), AuditLog.RESUME_EXPORT, Map.of("files", ids.size()));
    StreamingResponseBody body =
        out -> {
          try (ZipOutputStream zip = new ZipOutputStream(out)) {
            for (Long id : ids) {
              ResumeFile file = tx.execute(s -> files.findById(id).orElse(null));
              if (file == null) continue;
              zip.putNextEntry(new ZipEntry(id + "_" + safe(file.getFilename())));
              zip.write(file.getContent());
              zip.closeEntry();
            }
          }
        };
    return ResponseEntity.ok()
        .contentType(MediaType.parseMediaType("application/zip"))
        .header(
            HttpHeaders.CONTENT_DISPOSITION,
            ContentDisposition.attachment().filename("resumes-" + LocalDate.now() + ".zip").build().toString())
        .header(HttpHeaders.CACHE_CONTROL, "private, no-store")
        .body(body);
  }

  public record MlStatus(
      boolean configured, boolean reachable, long pendingTasks, long failingTasks, String lastError) {}

  @GetMapping("/ml/status")
  @Operation(summary = "ML service reachability and sync backlog")
  public MlStatus mlStatus() {
    return new MlStatus(
        ml.isEnabled(),
        ml.isHealthy(),
        syncTasks.countPending(),
        syncTasks.countFailing(),
        syncTasks.latestError());
  }

  public record ResyncResult(int resumes, int projects) {}

  @PostMapping("/ml/resync")
  @Transactional
  @Operation(summary = "Queue every parsed resume and every project for re-sync")
  public ResyncResult resync() {
    List<Long> resumeIds =
        profiles.findAll().stream()
            .filter(p -> p.getParseStatus() == ParseStatus.PARSED)
            .map(p -> p.getId())
            .toList();
    List<Long> projectIds = projects.findAllIds();
    mlSync.enqueueAll(MlSyncKind.RESUME_UPSERT, resumeIds);
    mlSync.enqueueAll(MlSyncKind.PROJECT_UPSERT, projectIds);
    audit.record(
        CurrentUser.id(), AuditLog.ML_RESYNC, Map.of("resumes", resumeIds.size(), "projects", projectIds.size()));
    return new ResyncResult(resumeIds.size(), projectIds.size());
  }

  public record AuditView(long id, Long actorId, String action, String details, java.time.Instant createdAt) {}

  @GetMapping("/audit")
  @Operation(summary = "Recent audit log entries")
  public List<AuditView> audit(
      @org.springframework.web.bind.annotation.RequestParam(defaultValue = "0") int page) {
    return auditEntries
        .findAllByOrderByCreatedAtDesc(org.springframework.data.domain.PageRequest.of(Math.max(page, 0), 50))
        .map(e -> new AuditView(e.getId(), e.getActorId(), e.getAction(), e.getDetails(), e.getCreatedAt()))
        .getContent();
  }

  private static String safe(String filename) {
    String name = filename == null ? "resume.pdf" : filename.replaceAll("[^A-Za-z0-9._-]", "_");
    return name.toLowerCase().endsWith(".pdf") ? name : name + ".pdf";
  }
}
