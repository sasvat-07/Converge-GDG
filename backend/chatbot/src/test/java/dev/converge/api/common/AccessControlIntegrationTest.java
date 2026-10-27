package dev.converge.api.common;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import dev.converge.api.support.IntegrationTest;
import dev.converge.api.support.TestPdfs;
import java.util.Map;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.http.HttpMethod;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

/**
 * The security matrix: anonymous callers get 401 everywhere, strangers cannot read other people's
 * resumes or private projects (and get 404 so ids can't be probed), admins only can use admin
 * endpoints.
 */
class AccessControlIntegrationTest extends IntegrationTest {

  static Stream<Arguments> protectedEndpoints() {
    return Stream.of(
        Arguments.of(HttpMethod.GET, "/api/me"),
        Arguments.of(HttpMethod.PATCH, "/api/me/profile"),
        Arguments.of(HttpMethod.PUT, "/api/me/skills"),
        Arguments.of(HttpMethod.GET, "/api/me/resume"),
        Arguments.of(HttpMethod.GET, "/api/me/settings"),
        Arguments.of(HttpMethod.GET, "/api/me/export"),
        Arguments.of(HttpMethod.DELETE, "/api/me"),
        Arguments.of(HttpMethod.GET, "/api/users/1"),
        Arguments.of(HttpMethod.GET, "/api/users/1/resume"),
        Arguments.of(HttpMethod.POST, "/api/projects"),
        Arguments.of(HttpMethod.GET, "/api/projects/explore"),
        Arguments.of(HttpMethod.GET, "/api/projects/mine"),
        Arguments.of(HttpMethod.GET, "/api/projects/1"),
        Arguments.of(HttpMethod.GET, "/api/projects/1/suggestions"),
        Arguments.of(HttpMethod.POST, "/api/projects/1/complete"),
        Arguments.of(HttpMethod.POST, "/api/projects/1/invites"),
        Arguments.of(HttpMethod.GET, "/api/requests/incoming"),
        Arguments.of(HttpMethod.GET, "/api/requests/summary"),
        Arguments.of(HttpMethod.POST, "/api/requests/1/accept"),
        Arguments.of(HttpMethod.GET, "/api/admin/ml/status"),
        Arguments.of(HttpMethod.GET, "/api/admin/resumes/export"));
  }

  @ParameterizedTest(name = "{0} {1}")
  @MethodSource("protectedEndpoints")
  void anonymousCallersAreRejected(HttpMethod method, String path) throws Exception {
    mvc.perform(MockMvcRequestBuilders.request(method, path).contentType("application/json").content("{}"))
        .andExpect(status().isUnauthorized());
  }

  @Test
  void resumesAreOnlyVisibleToConnectedMembers() throws Exception {
    TestUser owner = register("owner@campus.edu");
    TestUser candidate = register("candidate@campus.edu");
    TestUser stranger = register("stranger@campus.edu");
    mvc.perform(as(candidate, multipart("/api/me/resume").file(new MockMultipartFile("file", "cv.pdf", "application/pdf", TestPdfs.withText("cv")))));

    mvc.perform(as(stranger, get("/api/users/" + candidate.id() + "/resume"))).andExpect(status().isNotFound());
    mvc.perform(as(stranger, get("/api/users/" + candidate.id())))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.email").isEmpty())
        .andExpect(jsonPath("$.canViewResume").value(false));

    // An invitation connects the owner and the candidate (both directions).
    long project = createProject(owner, "Robot", "PUBLIC", "ROS");
    mvc.perform(jsonBody(as(owner, post("/api/projects/" + project + "/invites")), Map.of("userId", candidate.id())))
        .andExpect(status().isCreated());
    mvc.perform(as(owner, get("/api/users/" + candidate.id() + "/resume"))).andExpect(status().isOk());
    mvc.perform(as(owner, get("/api/users/" + candidate.id())))
        .andExpect(jsonPath("$.email").value("candidate@campus.edu"))
        .andExpect(jsonPath("$.canViewResume").value(true));
    mvc.perform(as(stranger, get("/api/users/" + candidate.id() + "/resume"))).andExpect(status().isNotFound());
  }

  @Test
  void teammatesOnlyProfilesAreHiddenFromStrangers() throws Exception {
    TestUser shy = register("shy@campus.edu");
    TestUser stranger = register("stranger2@campus.edu");
    mvc.perform(jsonBody(as(shy, patch("/api/me/settings")), Map.of("profileVisibility", "TEAMMATES", "showEmailToTeammates", false)));
    mvc.perform(as(stranger, get("/api/users/" + shy.id()))).andExpect(status().isNotFound());

    long project = createProject(shy, "Quiet project", "PUBLIC", "Go");
    addMember(project, shy, stranger);
    mvc.perform(as(stranger, get("/api/users/" + shy.id())))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.email").isEmpty());
  }

  @Test
  void privateProjectsDoNotExistForOutsiders() throws Exception {
    TestUser owner = register("powner@campus.edu");
    TestUser invitee = register("invitee@campus.edu");
    TestUser stranger = register("pstranger@campus.edu");
    long secret = createProject(owner, "Secret", "PRIVATE", "Python");

    mvc.perform(as(stranger, get("/api/projects/" + secret))).andExpect(status().isNotFound());
    mvc.perform(as(stranger, get("/api/projects/" + secret + "/suggestions"))).andExpect(status().isNotFound());
    mvc.perform(jsonBody(as(stranger, post("/api/projects/" + secret + "/invites")), Map.of("userId", invitee.id())))
        .andExpect(status().isNotFound());
    mvc.perform(as(stranger, get("/api/projects/explore"))).andExpect(jsonPath("$.totalElements").value(0));

    mvc.perform(jsonBody(as(owner, post("/api/projects/" + secret + "/invites")), Map.of("userId", invitee.id())));
    mvc.perform(as(invitee, get("/api/projects/" + secret)))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.viewerRole").value("INVITED"));
  }

  @Test
  void publicProjectOwnerActionsAreForbiddenToMembers() throws Exception {
    TestUser owner = register("o2@campus.edu");
    TestUser member = register("m2@campus.edu");
    long project = createProject(owner, "Open", "PUBLIC", "Go");
    addMember(project, owner, member);
    mvc.perform(as(member, post("/api/projects/" + project + "/complete"))).andExpect(status().isForbidden());
    mvc.perform(as(member, get("/api/projects/" + project + "/suggestions"))).andExpect(status().isForbidden());
  }

  @Test
  void requestsCanOnlyBeAnsweredByTheirTarget() throws Exception {
    TestUser owner = register("o3@campus.edu");
    TestUser target = register("t3@campus.edu");
    TestUser other = register("x3@campus.edu");
    long project = createProject(owner, "P", "PUBLIC", "Go");
    long requestId =
        read(mvc.perform(jsonBody(as(owner, post("/api/projects/" + project + "/invites")), Map.of("userId", target.id()))).andReturn())
            .at("/id")
            .asLong();
    mvc.perform(as(other, post("/api/requests/" + requestId + "/accept"))).andExpect(status().isNotFound());
    mvc.perform(as(owner, post("/api/requests/" + requestId + "/accept"))).andExpect(status().isNotFound());
    mvc.perform(as(target, post("/api/requests/" + requestId + "/accept"))).andExpect(status().isOk());
  }

  @Test
  void adminEndpointsRequireTheAdminRole() throws Exception {
    TestUser user = register("plain@campus.edu");
    TestUser admin = register("admin@campus.edu");
    makeAdmin(admin);
    mvc.perform(as(user, get("/api/admin/ml/status"))).andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("forbidden"));
    mvc.perform(as(admin, get("/api/admin/ml/status"))).andExpect(status().isOk()).andExpect(jsonPath("$.configured").value(true));
    mvc.perform(as(admin, get("/api/admin/audit"))).andExpect(status().isOk());
  }

  @Test
  void writeEndpointsIgnoreOtherUsersIds() throws Exception {
    // There is no way to address another member's profile, settings or resume for writing.
    TestUser a = register("a4@campus.edu");
    mvc.perform(jsonBody(as(a, put("/api/users/1/skills")), Map.of())).andExpect(status().is4xxClientError());
    mvc.perform(as(a, delete("/api/users/1"))).andExpect(status().is4xxClientError());
  }
}
