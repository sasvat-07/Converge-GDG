package dev.converge.api.project;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import dev.converge.api.support.IntegrationTest;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

class ProjectIntegrationTest extends IntegrationTest {

  @Test
  void createValidatesAndNormalisesTags() throws Exception {
    TestUser owner = register("owner@campus.edu", "Olivia");
    mvc.perform(jsonBody(as(owner, post("/api/projects")), Map.of("title", "", "type", "HACKATHON", "visibility", "PUBLIC", "requiredSkills", List.of())))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.errors.title").exists())
        .andExpect(jsonPath("$.errors.requiredSkills").exists());
    mvc.perform(
            jsonBody(
                as(owner, post("/api/projects")),
                Map.of(
                    "title", "  Robot  ",
                    "type", "RESEARCH",
                    "visibility", "PUBLIC",
                    "requiredSkills", List.of("AI, ML", "ai", " ROS "),
                    "githubRepo", "")))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.title").value("Robot"))
        .andExpect(jsonPath("$.requiredSkills").value(org.hamcrest.Matchers.contains("AI", "ML", "ROS")))
        .andExpect(jsonPath("$.githubRepo").isEmpty())
        .andExpect(jsonPath("$.owner.name").value("Olivia"))
        .andExpect(jsonPath("$.members.length()").value(1))
        .andExpect(jsonPath("$.members[0].role").value("OWNER"))
        .andExpect(jsonPath("$.viewerRole").value("OWNER"));
    assertThat(jdbc.queryForObject("select count(*) from ml_sync_tasks where kind = 'PROJECT_UPSERT'", Long.class)).isEqualTo(1L);
  }

  @Test
  void exploreSearchesFiltersSortsAndPaginates() throws Exception {
    TestUser owner = register("explorer@campus.edu");
    createProject(owner, "Campus Chatbot", "PUBLIC", "React", "Java");
    createProject(owner, "Robot Arm", "PUBLIC", "ROS", "Python");
    createProject(owner, "Hidden", "PRIVATE", "React");
    long done = createProject(owner, "Old Thing", "PUBLIC", "Go");
    mvc.perform(as(owner, post("/api/projects/" + done + "/complete")));

    JsonNode all = getJson(owner, "/api/projects/explore");
    assertThat(all.at("/totalElements").asInt()).isEqualTo(2); // active + public only
    assertThat(getJson(owner, "/api/projects/explore?skill=react").at("/content/0/title").asString()).isEqualTo("Campus Chatbot");
    assertThat(getJson(owner, "/api/projects/explore?q=ROBOT").at("/totalElements").asInt()).isEqualTo(1);
    assertThat(getJson(owner, "/api/projects/explore?q=python").at("/totalElements").asInt()).isEqualTo(1);
    assertThat(getJson(owner, "/api/projects/explore?q=100%25").at("/totalElements").asInt()).isZero();
    assertThat(getJson(owner, "/api/projects/explore?status=COMPLETED").at("/content/0/title").asString()).isEqualTo("Old Thing");
    assertThat(getJson(owner, "/api/projects/explore?sort=TITLE").at("/content/0/title").asString()).isEqualTo("Campus Chatbot");
    JsonNode page = getJson(owner, "/api/projects/explore?size=1&page=1");
    assertThat(page.at("/content").size()).isEqualTo(1);
    assertThat(page.at("/totalPages").asInt()).isEqualTo(2);
    mvc.perform(as(owner, get("/api/projects/explore?size=500"))).andExpect(status().isBadRequest());
    mvc.perform(as(owner, get("/api/projects/explore?type=NOPE"))).andExpect(status().isBadRequest());
  }

  @Test
  void mineFiltersByRoleAndStatus() throws Exception {
    TestUser a = register("a@campus.edu");
    TestUser b = register("b@campus.edu");
    long own = createProject(a, "Mine", "PRIVATE", "Go");
    long theirs = createProject(b, "Theirs", "PUBLIC", "Go");
    addMember(theirs, b, a);
    assertThat(getJson(a, "/api/projects/mine").at("/totalElements").asInt()).isEqualTo(2);
    assertThat(getJson(a, "/api/projects/mine?role=OWNER").at("/content/0/id").asLong()).isEqualTo(own);
    assertThat(getJson(a, "/api/projects/mine?role=MEMBER").at("/content/0/id").asLong()).isEqualTo(theirs);
    assertThat(getJson(a, "/api/projects/mine?status=COMPLETED").at("/totalElements").asInt()).isZero();
  }

  @Test
  void completingIsIdempotentAndPromptsEveryPairOnce() throws Exception {
    TestUser owner = register("lead@campus.edu");
    TestUser m1 = register("m1@campus.edu");
    TestUser m2 = register("m2@campus.edu");
    long project = createProject(owner, "Team", "PUBLIC", "Go");
    addMember(project, owner, m1);
    addMember(project, owner, m2);

    mvc.perform(as(owner, post("/api/projects/" + project + "/complete")))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("COMPLETED"))
        .andExpect(jsonPath("$.completedAt").isNotEmpty());
    mvc.perform(as(owner, post("/api/projects/" + project + "/complete"))).andExpect(status().isOk());

    // 3 members → 3 × 2 prompts, never duplicated (the legacy bug produced 10, then 20).
    assertThat(jdbc.queryForObject("select count(*) from team_requests where type = 'RATING'", Long.class)).isEqualTo(6L);
    JsonNode prompts = getJson(m1, "/api/requests/incoming?type=RATING");
    assertThat(prompts.at("/totalElements").asInt()).isEqualTo(2);
    long promptId = prompts.at("/content/0/id").asLong();
    mvc.perform(as(m1, post("/api/requests/" + promptId + "/accept")))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.code").value("rating_requires_submission"));
    mvc.perform(as(m1, post("/api/requests/" + promptId + "/decline"))).andExpect(jsonPath("$.status").value("DECLINED"));
    // Completed projects no longer take members.
    TestUser late = register("late@campus.edu");
    mvc.perform(jsonBody(as(owner, post("/api/projects/" + project + "/invites")), Map.of("userId", late.id())))
        .andExpect(status().isConflict());
  }

  @Test
  void inviteRules() throws Exception {
    TestUser owner = register("inviter@campus.edu");
    TestUser target = register("target@campus.edu");
    long project = createProject(owner, "Invites", "PUBLIC", "Go");

    long first =
        read(mvc.perform(jsonBody(as(owner, post("/api/projects/" + project + "/invites")), Map.of("email", "TARGET@campus.edu", "message", "Join!")))
                .andExpect(status().isCreated())
                .andReturn())
            .at("/id")
            .asLong();
    long again =
        read(mvc.perform(jsonBody(as(owner, post("/api/projects/" + project + "/invites")), Map.of("userId", target.id()))).andReturn())
            .at("/id")
            .asLong();
    assertThat(again).isEqualTo(first);

    mvc.perform(jsonBody(as(owner, post("/api/projects/" + project + "/invites")), Map.of("userId", owner.id())))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.code").value("self_invite"));
    mvc.perform(jsonBody(as(owner, post("/api/projects/" + project + "/invites")), Map.of("email", "ghost@campus.edu")))
        .andExpect(status().isNotFound());

    JsonNode summary = getJson(target, "/api/requests/summary");
    assertThat(summary.at("/invites").asInt()).isEqualTo(1);
    mvc.perform(as(target, post("/api/requests/" + first + "/accept"))).andExpect(jsonPath("$.status").value("ACCEPTED"));
    mvc.perform(as(target, post("/api/requests/" + first + "/accept")))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.code").value("request_not_pending"));
    mvc.perform(jsonBody(as(owner, post("/api/projects/" + project + "/invites")), Map.of("userId", target.id())))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.code").value("already_member"));
    assertThat(getJson(target, "/api/projects/" + project).at("/viewerRole").asString()).isEqualTo("MEMBER");
  }

  @Test
  void requestersCanWithdrawAndBadgeRespectsSettings() throws Exception {
    TestUser owner = register("w-owner@campus.edu");
    TestUser target = register("w-target@campus.edu");
    long project = createProject(owner, "Withdraw", "PUBLIC", "Go");
    long id =
        read(mvc.perform(jsonBody(as(owner, post("/api/projects/" + project + "/invites")), Map.of("userId", target.id()))).andReturn())
            .at("/id")
            .asLong();
    mvc.perform(jsonBody(as(target, org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch("/api/me/settings")), Map.of("notifications", Map.of("invites", false))));
    assertThat(getJson(target, "/api/requests/summary").at("/total").asInt()).isZero();
    mvc.perform(as(target, post("/api/requests/" + id + "/cancel"))).andExpect(status().isNotFound());
    mvc.perform(as(owner, post("/api/requests/" + id + "/cancel"))).andExpect(jsonPath("$.status").value("CANCELLED"));
  }
}
