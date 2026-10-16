package dev.converge.api.ml;

import static com.github.tomakehurst.wiremock.client.WireMock.aResponse;
import static com.github.tomakehurst.wiremock.client.WireMock.deleteRequestedFor;
import static com.github.tomakehurst.wiremock.client.WireMock.equalTo;
import static com.github.tomakehurst.wiremock.client.WireMock.postRequestedFor;
import static com.github.tomakehurst.wiremock.client.WireMock.urlEqualTo;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import com.github.tomakehurst.wiremock.client.WireMock;
import com.github.tomakehurst.wiremock.verification.LoggedRequest;
import dev.converge.api.support.Contracts;
import dev.converge.api.support.IntegrationTest;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import tools.jackson.databind.JsonNode;

class MlSyncIntegrationTest extends IntegrationTest {

  @Autowired MlSyncWorker worker;

  private JsonNode body(LoggedRequest request) {
    return json.readTree(request.getBodyAsString());
  }

  @Test
  void deliversResumeAndProjectPayloadsThatMatchTheContract() throws Exception {
    TestUser owner = register("owner@campus.edu", "Olivia");
    TestUser member = register("member@campus.edu", "Max");
    mvc.perform(jsonBody(as(member, put("/api/me/skills")), Map.of("programmingLanguages", List.of("Java"))));
    long project = createProject(owner, "Research bot", "PUBLIC", "Java");
    addMember(project, owner, member);
    mvc.perform(as(owner, post("/api/projects/" + project + "/complete")));

    worker.run();

    List<LoggedRequest> resumes = EXTERNAL.findAll(postRequestedFor(urlEqualTo("/api/resume/json/")));
    assertThat(resumes).hasSize(1);
    JsonNode resume = body(resumes.get(0));
    assertThat(Contracts.violations("ml/resume-upsert.request.schema.json", resume)).isEmpty();
    assertThat(resume.at("/user_id").asLong()).isEqualTo(member.id());
    assertThat(resume.at("/resume_json/profile/name").asString()).isEqualTo("Max");
    assertThat(resume.at("/resume_json/profile/availability").asString()).isEqualTo("high");
    // Trust comes from platform history: Max finished one project on Converge.
    assertThat(resume.at("/resume_json/reputation_signals/completed_projects").asInt()).isEqualTo(1);

    List<LoggedRequest> projects = EXTERNAL.findAll(postRequestedFor(urlEqualTo("/api/project/embed/")));
    assertThat(projects).hasSize(1);
    JsonNode projectBody = body(projects.get(0));
    assertThat(Contracts.violations("ml/project-embed.request.schema.json", projectBody)).isEmpty();
    assertThat(projectBody.at("/parsed_json/project_type").asString()).isEqualTo("hackathon");
    assertThat(projectBody.at("/parsed_json/project_category").asString()).isEqualTo("HACKATHON");

    EXTERNAL.verify(postRequestedFor(urlEqualTo("/api/resume/json/")).withHeader("X-Service-Token", equalTo("test-service-token")));
    assertThat(syncTasks.countPending()).isZero();

    // Nothing left to send: a second run is a no-op.
    EXTERNAL.resetRequests();
    worker.run();
    assertThat(EXTERNAL.getAllServeEvents()).isEmpty();
  }

  @Test
  void failedDeliveriesAreRetriedWithBackoff() throws Exception {
    TestUser owner = register("retry@campus.edu");
    createProject(owner, "Retry", "PUBLIC", "Go");
    EXTERNAL.stubFor(WireMock.post(urlEqualTo("/api/project/embed/")).willReturn(aResponse().withStatus(503)));

    worker.run();
    assertThat(syncTasks.countFailing()).isEqualTo(1);
    assertThat(jdbc.queryForObject("select next_attempt_at > now() from ml_sync_tasks where kind = 'PROJECT_UPSERT'", Boolean.class)).isTrue();
    assertThat(syncTasks.latestError()).contains("503");

    // Once due again and the service recovers, it is delivered.
    jdbc.update("update ml_sync_tasks set next_attempt_at = now()");
    EXTERNAL.stubFor(WireMock.post(urlEqualTo("/api/project/embed/")).willReturn(WireMock.ok()));
    worker.run();
    assertThat(syncTasks.countPending()).isZero();
    assertThat(MlSyncWorker.backoff(1).toSeconds()).isEqualTo(30);
    assertThat(MlSyncWorker.backoff(3).toSeconds()).isEqualTo(120);
    assertThat(MlSyncWorker.backoff(30).toHours()).isEqualTo(6);
  }

  @Test
  void deletingAnAccountTellsTheMlServiceToForgetIt() throws Exception {
    TestUser user = register("forget@campus.edu");
    long project = createProject(user, "Solo", "PUBLIC", "Go");
    long profileId = jdbc.queryForObject("select id from profiles where user_id = ?", Long.class, user.id());
    worker.run();
    mvc.perform(jsonBody(as(user, delete("/api/me")), Map.of("confirmEmail", "forget@campus.edu")));
    worker.run();
    EXTERNAL.verify(deleteRequestedFor(urlEqualTo("/api/resume/" + profileId + "/")));
    EXTERNAL.verify(deleteRequestedFor(urlEqualTo("/api/project/" + project + "/")));
  }

  @Test
  void deletesOfAlreadyMissingRecordsCountAsDone() throws Exception {
    EXTERNAL.stubFor(WireMock.delete(urlEqualTo("/api/resume/42/")).willReturn(aResponse().withStatus(404)));
    jdbc.update("insert into ml_sync_tasks (kind, entity_id) values ('RESUME_DELETE', 42)");
    worker.run();
    assertThat(syncTasks.countPending()).isZero();
  }
}
