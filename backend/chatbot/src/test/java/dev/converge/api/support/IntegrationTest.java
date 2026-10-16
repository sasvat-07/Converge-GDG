package dev.converge.api.support;

import static com.github.tomakehurst.wiremock.core.WireMockConfiguration.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import com.github.tomakehurst.wiremock.WireMockServer;
import com.github.tomakehurst.wiremock.client.WireMock;
import dev.converge.api.ml.MlSyncTaskRepository;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.AbstractMockHttpServletRequestBuilder;
import org.testcontainers.postgresql.PostgreSQLContainer;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * Base class for API integration tests: the real application against a real PostgreSQL
 * (Testcontainers) with WireMock standing in for Gemini and the ML service. Containers start once
 * per JVM and every test starts from empty tables.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
public abstract class IntegrationTest {

  protected static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:16-alpine");
  protected static final WireMockServer EXTERNAL = new WireMockServer(options().dynamicPort());
  protected static final String STRONG_PASSWORD = "Corr3ct-Horse-Battery";

  static {
    POSTGRES.start();
    EXTERNAL.start();
  }

  @DynamicPropertySource
  static void properties(DynamicPropertyRegistry registry) {
    registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
    registry.add("spring.datasource.username", POSTGRES::getUsername);
    registry.add("spring.datasource.password", POSTGRES::getPassword);
    registry.add("converge.gemini.base-url", EXTERNAL::baseUrl);
    registry.add("converge.ml.base-url", EXTERNAL::baseUrl);
  }

  @Autowired protected MockMvc mvc;
  @Autowired protected JsonMapper json;
  @Autowired protected JdbcTemplate jdbc;
  @Autowired protected MlSyncTaskRepository syncTasks;

  @BeforeEach
  void resetState() {
    jdbc.execute(
        "truncate users, profiles, resume_files, user_settings, projects, project_members,"
            + " team_requests, ml_sync_tasks, admin_audit_log restart identity cascade");
    EXTERNAL.resetAll();
    EXTERNAL.stubFor(WireMock.any(WireMock.anyUrl()).atPriority(10).willReturn(WireMock.ok()));
  }

  // ------------------------------------------------------------------ helpers

  /** A signed-in test member. */
  public record TestUser(long id, String email, String token) {
    public String bearer() {
      return "Bearer " + token;
    }
  }

  protected TestUser register(String email) throws Exception {
    return register(email, email.substring(0, email.indexOf('@')));
  }

  protected TestUser register(String email, String name) throws Exception {
    MvcResult result =
        mvc.perform(
                post("/auth/register")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(
                        toJson(
                            Map.of(
                                "email", email,
                                "password", STRONG_PASSWORD,
                                "name", name,
                                "availability", "HIGH"))))
            .andReturn();
    if (result.getResponse().getStatus() != 201) {
      throw new AssertionError("register failed: " + result.getResponse().getContentAsString());
    }
    JsonNode body = read(result);
    return new TestUser(body.at("/me/user/id").asLong(), email, body.at("/token").asString());
  }

  protected void makeAdmin(TestUser user) {
    jdbc.update("update users set role = 'ADMIN' where id = ?", user.id());
  }

  protected <B extends AbstractMockHttpServletRequestBuilder<B>> B as(TestUser user, B request) {
    return request.header(HttpHeaders.AUTHORIZATION, user.bearer());
  }

  protected <B extends AbstractMockHttpServletRequestBuilder<B>> B jsonBody(B request, Object body) {
    return request.contentType(MediaType.APPLICATION_JSON).content(toJson(body));
  }

  /** Creates a project and returns its id. */
  protected long createProject(TestUser owner, String title, String visibility, String... skills)
      throws Exception {
    MvcResult result =
        mvc.perform(
                jsonBody(
                    as(owner, post("/api/projects")),
                    Map.of(
                        "title", title,
                        "type", "HACKATHON",
                        "visibility", visibility,
                        "description", title + " description",
                        "requiredSkills", java.util.List.of(skills))))
            .andReturn();
    if (result.getResponse().getStatus() != 201) {
      throw new AssertionError("create project failed: " + result.getResponse().getContentAsString());
    }
    return read(result).at("/id").asLong();
  }

  /** Invites {@code member} to the project and has them accept. */
  protected void addMember(long projectId, TestUser owner, TestUser member) throws Exception {
    MvcResult invite =
        mvc.perform(jsonBody(as(owner, post("/api/projects/" + projectId + "/invites")), Map.of("userId", member.id())))
            .andReturn();
    long requestId = read(invite).at("/id").asLong();
    mvc.perform(as(member, post("/api/requests/" + requestId + "/accept")));
  }

  protected JsonNode getJson(TestUser user, String path) throws Exception {
    return read(mvc.perform(as(user, get(path))).andReturn());
  }

  protected String toJson(Object value) {
    return json.writeValueAsString(value);
  }

  protected JsonNode read(MvcResult result) throws Exception {
    String body = result.getResponse().getContentAsString();
    return body.isEmpty() ? json.nullNode() : json.readTree(body);
  }
}
