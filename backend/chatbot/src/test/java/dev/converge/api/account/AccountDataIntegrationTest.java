package dev.converge.api.account;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.asyncDispatch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import dev.converge.api.support.IntegrationTest;
import dev.converge.api.support.TestPdfs;
import java.io.ByteArrayInputStream;
import java.util.HashMap;
import java.util.Map;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MvcResult;

class AccountDataIntegrationTest extends IntegrationTest {

  private Map<String, byte[]> unzip(byte[] zip) throws Exception {
    Map<String, byte[]> entries = new HashMap<>();
    try (ZipInputStream in = new ZipInputStream(new ByteArrayInputStream(zip))) {
      ZipEntry entry;
      while ((entry = in.getNextEntry()) != null) entries.put(entry.getName(), in.readAllBytes());
    }
    return entries;
  }

  private byte[] streamed(MvcResult started) throws Exception {
    return mvc.perform(asyncDispatch(started)).andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();
  }

  @Test
  void exportContainsEverythingWeHold() throws Exception {
    TestUser user = register("export@campus.edu", "Exporter");
    byte[] pdf = TestPdfs.withText("my cv");
    mvc.perform(as(user, multipart("/api/me/resume").file(new MockMultipartFile("file", "cv.pdf", "application/pdf", pdf))));
    createProject(user, "Exported project", "PRIVATE", "Go");

    MvcResult started = mvc.perform(as(user, get("/api/me/export"))).andExpect(request().asyncStarted()).andReturn();
    Map<String, byte[]> files = unzip(streamed(started));
    assertThat(files).containsKeys("README.json", "account.json", "projects.json", "requests.json", "resume.pdf");
    assertThat(new String(files.get("account.json"))).contains("export@campus.edu", "Exporter");
    assertThat(new String(files.get("projects.json"))).contains("Exported project");
    assertThat(files.get("resume.pdf")).isEqualTo(pdf);
  }

  @Test
  void deletionNeedsTheExactEmailAndHandsTeamProjectsOn() throws Exception {
    TestUser owner = register("leaving@campus.edu");
    TestUser stays = register("stays@campus.edu");
    long team = createProject(owner, "Team project", "PUBLIC", "Go");
    long solo = createProject(owner, "Solo project", "PUBLIC", "Go");
    addMember(team, owner, stays);

    mvc.perform(jsonBody(as(owner, delete("/api/me")), Map.of("confirmEmail", "someone@else.edu")))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.code").value("confirmation_mismatch"));
    mvc.perform(jsonBody(as(owner, delete("/api/me")), Map.of("confirmEmail", "LEAVING@campus.edu")))
        .andExpect(status().isNoContent());

    mvc.perform(as(stays, get("/api/projects/" + team)))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.viewerRole").value("OWNER"))
        .andExpect(jsonPath("$.members.length()").value(1));
    mvc.perform(as(stays, get("/api/projects/" + solo))).andExpect(status().isNotFound());
    assertThat(jdbc.queryForObject("select count(*) from users where email = 'leaving@campus.edu'", Long.class)).isZero();
    assertThat(jdbc.queryForObject("select count(*) from admin_audit_log where action = 'ACCOUNT_DELETED'", Long.class)).isEqualTo(1L);
  }

  @Test
  void adminResumeExportIsStreamedAndAudited() throws Exception {
    TestUser admin = register("boss@campus.edu");
    makeAdmin(admin);
    TestUser a = register("a@campus.edu");
    mvc.perform(as(a, multipart("/api/me/resume").file(new MockMultipartFile("file", "same.pdf", "application/pdf", TestPdfs.withText("a")))));
    TestUser b = register("b@campus.edu");
    mvc.perform(as(b, multipart("/api/me/resume").file(new MockMultipartFile("file", "same.pdf", "application/pdf", TestPdfs.withText("b")))));

    MvcResult started = mvc.perform(as(admin, get("/api/admin/resumes/export"))).andExpect(request().asyncStarted()).andReturn();
    Map<String, byte[]> files = unzip(streamed(started));
    assertThat(files).hasSize(2); // same file names no longer collide
    assertThat(jdbc.queryForObject("select count(*) from admin_audit_log where action = 'RESUME_BULK_EXPORT'", Long.class)).isEqualTo(1L);
  }
}
