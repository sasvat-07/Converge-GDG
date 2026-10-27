package dev.converge.api.profile;

import dev.converge.api.admin.AuditLog;
import dev.converge.api.common.ApiException;
import dev.converge.api.ml.MlSyncKind;
import dev.converge.api.ml.MlSyncService;
import dev.converge.api.project.MemberRole;
import dev.converge.api.project.Project;
import dev.converge.api.project.ProjectMember;
import dev.converge.api.project.ProjectMemberRepository;
import dev.converge.api.project.ProjectRepository;
import dev.converge.api.project.ProjectService;
import dev.converge.api.request.RequestService;
import dev.converge.api.user.User;
import dev.converge.api.user.UserRepository;
import java.io.IOException;
import java.io.OutputStream;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.SerializationFeature;
import tools.jackson.databind.json.JsonMapper;

/** Personal data rights: download everything we hold about you, or delete your account. */
@Service
public class AccountDataService {

  private final UserRepository users;
  private final ProfileService profiles;
  private final ResumeFileRepository files;
  private final ProjectRepository projects;
  private final ProjectMemberRepository members;
  private final ProjectService projectService;
  private final RequestService requests;
  private final MlSyncService mlSync;
  private final AuditLog audit;
  private final JsonMapper json;

  public AccountDataService(
      UserRepository users,
      ProfileService profiles,
      ResumeFileRepository files,
      ProjectRepository projects,
      ProjectMemberRepository members,
      ProjectService projectService,
      RequestService requests,
      MlSyncService mlSync,
      AuditLog audit,
      JsonMapper json) {
    this.users = users;
    this.profiles = profiles;
    this.files = files;
    this.projects = projects;
    this.members = members;
    this.projectService = projectService;
    this.requests = requests;
    this.mlSync = mlSync;
    this.audit = audit;
    this.json = json.rebuild().enable(SerializationFeature.INDENT_OUTPUT).build();
  }

  /** Writes a ZIP with the account, profile, settings, projects, requests and the resume PDF. */
  @Transactional(readOnly = true)
  public void export(long userId, OutputStream out) throws IOException {
    Profile profile = profiles.profileOf(userId);
    Map<String, Object> readme = new LinkedHashMap<>();
    readme.put("exportedAt", Instant.now().toString());
    readme.put(
        "contents",
        List.of(
            "account.json – your account, profile, parsed resume and settings",
            "projects.json – projects you own or belong to",
            "requests.json – invitations, join requests and rating prompts involving you",
            "resume.pdf – the resume you uploaded (if any)"));
    try (ZipOutputStream zip = new ZipOutputStream(out)) {
      put(zip, "README.json", json.writeValueAsBytes(readme));
      put(zip, "account.json", json.writeValueAsBytes(profiles.me(userId)));
      put(
          zip,
          "projects.json",
          json.writeValueAsBytes(projectService.mine(userId, null, null, 0, 1000).content()));
      put(zip, "requests.json", json.writeValueAsBytes(requests.allInvolving(userId)));
      var resume = files.findById(profile.getId());
      if (resume.isPresent()) put(zip, "resume.pdf", resume.get().getContent());
    }
  }

  /**
   * Deletes the account. Projects that still have other members are handed to the member who
   * joined first; projects with no one else are deleted. The ML service is told to forget the
   * resume and deleted projects.
   */
  @Transactional
  public void delete(long userId, String confirmEmail) {
    User user = users.findById(userId).orElseThrow(() -> ApiException.notFound("Account"));
    if (confirmEmail == null || !confirmEmail.trim().equalsIgnoreCase(user.getEmail())) {
      throw ApiException.badRequest(
          "confirmation_mismatch", "Type your e-mail address exactly to confirm deletion");
    }
    long profileId = profiles.profileOf(userId).getId();
    List<Long> toDelete = new java.util.ArrayList<>();
    for (Project project : projects.findAllByOwnerId(userId)) {
      List<ProjectMember> others =
          members.findAllByProjectIdOrderByJoinedAt(project.getId()).stream()
              .filter(m -> m.getUser().getId() != userId)
              .toList();
      if (others.isEmpty()) {
        toDelete.add(project.getId());
      } else {
        ProjectMember heir = others.get(0);
        heir.setRole(MemberRole.OWNER);
        project.setOwner(heir.getUser());
        mlSync.enqueue(MlSyncKind.PROJECT_UPSERT, project.getId());
      }
    }
    mlSync.enqueue(MlSyncKind.RESUME_DELETE, profileId);
    for (Long projectId : toDelete) {
      mlSync.enqueue(MlSyncKind.PROJECT_DELETE, projectId);
      projects.hardDelete(projectId);
    }
    users.hardDelete(userId);
    audit.record(null, AuditLog.ACCOUNT_DELETED, Map.of("userId", userId));
  }

  private static void put(ZipOutputStream zip, String name, byte[] bytes) throws IOException {
    zip.putNextEntry(new ZipEntry(name));
    zip.write(bytes);
    zip.closeEntry();
  }
}
