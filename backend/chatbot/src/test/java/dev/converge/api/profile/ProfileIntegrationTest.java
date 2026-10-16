package dev.converge.api.profile;

import static com.github.tomakehurst.wiremock.client.WireMock.equalTo;
import static com.github.tomakehurst.wiremock.client.WireMock.postRequestedFor;
import static com.github.tomakehurst.wiremock.client.WireMock.urlPathMatching;
import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import dev.converge.api.support.ExternalStubs;
import dev.converge.api.support.IntegrationTest;
import dev.converge.api.support.TestPdfs;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;
import tools.jackson.databind.JsonNode;

class ProfileIntegrationTest extends IntegrationTest {

  private MockMultipartFile pdf(byte[] bytes) {
    return new MockMultipartFile("file", "my resume.pdf", "application/pdf", bytes);
  }

  private JsonNode awaitParse(TestUser user) {
    return await()
        .atMost(Duration.ofSeconds(15))
        .until(() -> getJson(user, "/api/me").at("/profile"), p -> !p.at("/parseStatus").asString().equals("PENDING"));
  }

  @Test
  void uploadedResumeIsParsedAndSanitised() throws Exception {
    ExternalStubs.geminiReturns(EXTERNAL, ExternalStubs.sampleResume());
    TestUser user = register("parse@campus.edu", "Pat");

    mvc.perform(as(user, multipart("/api/me/resume").file(pdf(TestPdfs.withText("Pat", "Java, Python, React")))))
        .andExpect(status().isAccepted())
        .andExpect(jsonPath("$.parseStatus").value("PENDING"))
        .andExpect(jsonPath("$.resumeFile.filename").value("my resume.pdf"));

    JsonNode profile = awaitParse(user);
    assertThat(profile.at("/parseStatus").asString()).isEqualTo("PARSED");
    assertThat(profile.at("/resume/skills/programmingLanguages").toString()).contains("Java", "Python");
    assertThat(profile.at("/resume/experienceLevel/overall").asString()).isEqualTo("intermediate");
    // The member's own name wins over the parser's guess, and blanks are filled in.
    assertThat(profile.at("/name").asString()).isEqualTo("Pat");
    assertThat(profile.at("/department").asString()).isEqualTo("Computer Science");
    // LLM-reported reputation never reaches storage.
    String stored = jdbc.queryForObject("select parsed_resume::text from profiles where user_id = ?", String.class, user.id());
    assertThat(stored).doesNotContain("reputation_signals");

    // The key travels in a header, never in the URL, and the resume is delimited as data.
    EXTERNAL.verify(
        postRequestedFor(urlPathMatching(ExternalStubs.GEMINI_PATH))
            .withHeader("x-goog-api-key", equalTo("test-gemini-key"))
            .withoutQueryParam("key"));
    // A sync to the ML store was queued.
    assertThat(jdbc.queryForObject("select count(*) from ml_sync_tasks where kind = 'RESUME_UPSERT'", Long.class)).isEqualTo(1L);
  }

  @Test
  void parseFailuresAreVisibleAndRetryable() throws Exception {
    ExternalStubs.geminiFails(EXTERNAL, 500);
    TestUser user = register("fail@campus.edu");
    mvc.perform(as(user, multipart("/api/me/resume").file(pdf(TestPdfs.withText("hello world"))))).andExpect(status().isAccepted());
    JsonNode failed = awaitParse(user);
    assertThat(failed.at("/parseStatus").asString()).isEqualTo("FAILED");
    assertThat(failed.at("/parseError").asString()).contains("couldn't parse");

    ExternalStubs.geminiReturns(EXTERNAL, ExternalStubs.sampleResume());
    mvc.perform(as(user, post("/api/me/resume/reparse"))).andExpect(status().isAccepted());
    assertThat(awaitParse(user).at("/parseStatus").asString()).isEqualTo("PARSED");
  }

  @Test
  void scannedPdfsGetAHelpfulMessage() throws Exception {
    TestUser user = register("scan@campus.edu");
    mvc.perform(as(user, multipart("/api/me/resume").file(pdf(TestPdfs.blank())))).andExpect(status().isAccepted());
    JsonNode failed = awaitParse(user);
    assertThat(failed.at("/parseStatus").asString()).isEqualTo("FAILED");
    assertThat(failed.at("/parseError").asString()).contains("text-based PDF");
  }

  @Test
  void rejectsNonPdfsAndOversizedFiles() throws Exception {
    TestUser user = register("bad@campus.edu");
    mvc.perform(as(user, multipart("/api/me/resume").file(new MockMultipartFile("file", "cv.pdf", "application/pdf", "hello".getBytes()))))
        .andExpect(status().isUnsupportedMediaType())
        .andExpect(jsonPath("$.code").value("not_a_pdf"));
    byte[] big = new byte[6 * 1024 * 1024];
    System.arraycopy("%PDF-".getBytes(), 0, big, 0, 5);
    mvc.perform(as(user, multipart("/api/me/resume").file(pdf(big)))).andExpect(status().isContentTooLarge());
    mvc.perform(as(user, post("/api/me/resume/reparse"))).andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("no_resume"));
  }

  @Test
  void downloadsOwnResume() throws Exception {
    TestUser user = register("dl@campus.edu");
    byte[] bytes = TestPdfs.withText("download me");
    mvc.perform(as(user, multipart("/api/me/resume").file(pdf(bytes))));
    mvc.perform(as(user, get("/api/me/resume")))
        .andExpect(status().isOk())
        .andExpect(content().contentType("application/pdf"))
        .andExpect(content().bytes(bytes));
  }

  @Test
  void updatesProfileWithPatchSemanticsAndValidation() throws Exception {
    TestUser user = register("edit@campus.edu", "Edith");
    mvc.perform(jsonBody(as(user, patch("/api/me/profile")), Map.of("department", "Physics", "githubUrl", "https://github.com/edith", "avatarColor", "teal")))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.name").value("Edith"))
        .andExpect(jsonPath("$.department").value("Physics"))
        .andExpect(jsonPath("$.avatarColor").value("teal"));
    mvc.perform(jsonBody(as(user, patch("/api/me/profile")), Map.of("department", "")))
        .andExpect(jsonPath("$.department").isEmpty());
    mvc.perform(jsonBody(as(user, patch("/api/me/profile")), Map.of("githubUrl", "javascript:alert(1)")))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.errors.githubUrl").exists());
  }

  @Test
  void skillsAreCleanedAndMakeTheMemberMatchable() throws Exception {
    TestUser user = register("skills@campus.edu");
    mvc.perform(
            jsonBody(
                as(user, put("/api/me/skills")),
                Map.of("programmingLanguages", List.of(" Java", "java", "Go, Rust"), "domainSkills", List.of())))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.parseStatus").value("PARSED"))
        .andExpect(jsonPath("$.resume.skills.programmingLanguages.length()").value(3))
        .andExpect(jsonPath("$.resume.skills.programmingLanguages[1]").value("Go"));
  }

  @Test
  void settingsUsePatchSemantics() throws Exception {
    TestUser user = register("settings@campus.edu");
    mvc.perform(
            jsonBody(
                as(user, patch("/api/me/settings")),
                Map.of("profileVisibility", "TEAMMATES", "notifications", Map.of("ratings", false))))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.profileVisibility").value("TEAMMATES"))
        .andExpect(jsonPath("$.notifications.ratings").value(false))
        .andExpect(jsonPath("$.notifications.invites").value(true))
        .andExpect(jsonPath("$.showEmailToTeammates").value(true));
  }
}
