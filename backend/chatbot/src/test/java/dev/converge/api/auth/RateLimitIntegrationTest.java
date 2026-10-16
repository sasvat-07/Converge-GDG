package dev.converge.api.auth;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import dev.converge.api.support.IntegrationTest;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.test.context.TestPropertySource;

@TestPropertySource(
    properties = {
      "converge.auth.rate-limit.enabled=true",
      "converge.auth.rate-limit.auth-requests-per-minute=3"
    })
class RateLimitIntegrationTest extends IntegrationTest {

  @Test
  void throttlesRepeatedLoginAttempts() throws Exception {
    var body = Map.of("email", "x@campus.edu", "password", "wrong-password-1");
    for (int i = 0; i < 3; i++) {
      mvc.perform(jsonBody(post("/auth/login"), body)).andExpect(status().isUnauthorized());
    }
    mvc.perform(jsonBody(post("/auth/login"), body))
        .andExpect(status().isTooManyRequests())
        .andExpect(header().exists("Retry-After"))
        .andExpect(jsonPath("$.code").value("rate_limited"));
  }
}
