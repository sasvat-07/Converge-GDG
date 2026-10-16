package dev.converge.api.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import dev.converge.api.support.IntegrationTest;
import java.util.Map;
import org.junit.jupiter.api.Test;

class AuthIntegrationTest extends IntegrationTest {

  @Test
  void registerCreatesAccountProfileAndSettings() throws Exception {
    mvc.perform(
            jsonBody(
                post("/auth/register"),
                Map.of("email", "Ada@Campus.edu", "password", STRONG_PASSWORD, "name", "Ada", "availability", "HIGH")))
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.newAccount").value(true))
        .andExpect(jsonPath("$.me.user.email").value("ada@campus.edu"))
        .andExpect(jsonPath("$.me.user.role").value("USER"))
        .andExpect(jsonPath("$.me.profile.parseStatus").value("NONE"))
        .andExpect(jsonPath("$.me.settings.profileVisibility").value("CAMPUS"));
  }

  @Test
  void rejectsInvalidAndWeakInput() throws Exception {
    mvc.perform(jsonBody(post("/auth/register"), Map.of("email", "not-an-email", "password", "short")))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.code").value("validation_failed"))
        .andExpect(jsonPath("$.errors.email").exists())
        .andExpect(jsonPath("$.errors.password").exists());
    mvc.perform(jsonBody(post("/auth/register"), Map.of("email", "a@campus.edu", "password", "password123")))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.code").value("weak_password"));
    mvc.perform(jsonBody(post("/auth/register"), Map.of("email", "alice@campus.edu", "password", "alice-rocks-99")))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.code").value("weak_password"));
  }

  @Test
  void duplicateEmailIsCaseInsensitive() throws Exception {
    register("dup@campus.edu");
    mvc.perform(jsonBody(post("/auth/register"), Map.of("email", "DUP@campus.edu", "password", STRONG_PASSWORD)))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.code").value("email_taken"));
  }

  @Test
  void loginUsesOneGenericErrorForUnknownEmailAndWrongPassword() throws Exception {
    register("bob@campus.edu");
    String unknown =
        mvc.perform(jsonBody(post("/auth/login"), Map.of("email", "nobody@campus.edu", "password", "whatever-1")))
            .andExpect(status().isUnauthorized())
            .andReturn()
            .getResponse()
            .getContentAsString();
    String wrong =
        mvc.perform(jsonBody(post("/auth/login"), Map.of("email", "bob@campus.edu", "password", "whatever-1")))
            .andExpect(status().isUnauthorized())
            .andReturn()
            .getResponse()
            .getContentAsString();
    assertThat(json.readTree(unknown).at("/detail")).isEqualTo(json.readTree(wrong).at("/detail"));
    mvc.perform(jsonBody(post("/auth/login"), Map.of("email", "BOB@campus.edu", "password", STRONG_PASSWORD)))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.newAccount").value(false))
        .andExpect(jsonPath("$.token").isNotEmpty());
  }

  @Test
  void tokensStopWorkingWhenTheAccountIsDeletedOrDisabled() throws Exception {
    TestUser carol = register("carol@campus.edu");
    TestUser dave = register("dave@campus.edu");
    mvc.perform(as(carol, get("/api/me"))).andExpect(status().isOk());

    jdbc.update("update users set disabled = true where id = ?", dave.id());
    mvc.perform(as(dave, get("/api/me")))
        .andExpect(status().isUnauthorized())
        .andExpect(jsonPath("$.code").value("invalid_token"));

    mvc.perform(jsonBody(as(carol, delete("/api/me")), Map.of("confirmEmail", "carol@campus.edu")))
        .andExpect(status().isNoContent());
    mvc.perform(as(carol, get("/api/me"))).andExpect(status().isUnauthorized());
  }

  @Test
  void garbageAndForeignTokensAreRejected() throws Exception {
    mvc.perform(get("/api/me").header("Authorization", "Bearer not.a.jwt"))
        .andExpect(status().isUnauthorized())
        .andExpect(jsonPath("$.code").value("invalid_token"));
    mvc.perform(get("/api/me")).andExpect(status().isUnauthorized()).andExpect(jsonPath("$.code").value("unauthenticated"));
  }

  @Test
  void microsoftSignInIsOffUnlessConfigured() throws Exception {
    mvc.perform(jsonBody(post("/auth/microsoft"), Map.of("idToken", "x.y.z")))
        .andExpect(status().isForbidden());
  }
}
