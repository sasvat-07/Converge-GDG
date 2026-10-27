package dev.converge.api.project;

import static com.github.tomakehurst.wiremock.client.WireMock.aResponse;
import static com.github.tomakehurst.wiremock.client.WireMock.urlPathMatching;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.github.tomakehurst.wiremock.client.WireMock;
import dev.converge.api.support.ExternalStubs;
import dev.converge.api.support.ExternalStubs.Match;
import dev.converge.api.support.IntegrationTest;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

class SuggestionsIntegrationTest extends IntegrationTest {

  private long profileId(TestUser user) {
    return jdbc.queryForObject("select id from profiles where user_id = ?", Long.class, user.id());
  }

  @Test
  void excludesTeamInviteesAndAdminsAndExplainsSkills() throws Exception {
    TestUser owner = register("owner@campus.edu");
    TestUser member = register("member@campus.edu");
    TestUser invited = register("invited@campus.edu");
    TestUser admin = register("admin@campus.edu");
    TestUser good = register("good@campus.edu", "Good Fit");
    TestUser ok = register("ok@campus.edu", "Ok Fit");
    makeAdmin(admin);
    mvc.perform(jsonBody(as(good, put("/api/me/skills")), Map.of("programmingLanguages", List.of("python"), "toolsPlatforms", List.of("ROS"))));
    long project = createProject(owner, "Robot", "PUBLIC", "Python", "ROS", "C++");
    addMember(project, owner, member);
    mvc.perform(jsonBody(as(owner, post("/api/projects/" + project + "/invites")), Map.of("userId", invited.id())));

    ExternalStubs.mlMatches(
        EXTERNAL,
        new Match(profileId(owner), 0.99, 3),
        new Match(profileId(member), 0.95, 3),
        new Match(profileId(invited), 0.93, 0),
        new Match(profileId(admin), 0.92, 0),
        new Match(profileId(good), 0.80, 0),
        new Match(profileId(ok), 0.60, 4),
        new Match(999_999, 0.55, 0));

    JsonNode suggestions = getJson(owner, "/api/projects/" + project + "/suggestions?top=5");
    assertThat(suggestions.size()).isEqualTo(2);
    assertThat(suggestions.at("/0/name").asString()).isEqualTo("Good Fit");
    assertThat(suggestions.at("/0/newMember").asBoolean()).isTrue();
    assertThat(suggestions.at("/0/matchedSkills").toString()).contains("Python", "ROS");
    assertThat(suggestions.at("/0/missingSkills").toString()).contains("C++");
    assertThat(suggestions.at("/1/newMember").asBoolean()).isFalse();
    assertThat(suggestions.toString()).doesNotContain("@campus.edu"); // no e-mails leak to owners

    EXTERNAL.verify(
        WireMock.postRequestedFor(urlPathMatching("/api/project/match/" + project + "/"))
            .withHeader("X-Service-Token", WireMock.equalTo("test-service-token")));

    JsonNode top1 = getJson(owner, "/api/projects/" + project + "/suggestions?top=1");
    assertThat(top1.size()).isEqualTo(1);
  }

  @Test
  void mlProblemsBecomeFriendlyErrors() throws Exception {
    TestUser owner = register("owner2@campus.edu");
    long project = createProject(owner, "P", "PUBLIC", "Go");
    EXTERNAL.stubFor(WireMock.post(urlPathMatching("/api/project/match/.*")).willReturn(aResponse().withStatus(404)));
    mvc.perform(as(owner, get("/api/projects/" + project + "/suggestions")))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.code").value("project_not_indexed"));
    EXTERNAL.stubFor(WireMock.post(urlPathMatching("/api/project/match/.*")).willReturn(aResponse().withStatus(500)));
    mvc.perform(as(owner, get("/api/projects/" + project + "/suggestions")))
        .andExpect(status().isServiceUnavailable())
        .andExpect(jsonPath("$.code").value("ml_unavailable"));
  }
}
