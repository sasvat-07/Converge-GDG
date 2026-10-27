package dev.converge.api;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import dev.converge.api.support.IntegrationTest;
import org.junit.jupiter.api.Test;

class ApplicationSmokeTest extends IntegrationTest {

  @Test
  void bootsAndReportsHealthy() throws Exception {
    mvc.perform(get("/actuator/health")).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("UP"));
  }

  @Test
  void publicConfigAndTaxonomyNeedNoToken() throws Exception {
    mvc.perform(get("/auth/config"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.passwordLoginEnabled").value(true))
        .andExpect(jsonPath("$.microsoft.enabled").value(false));
    mvc.perform(get("/api/meta/taxonomy"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.projectTypes[?(@.value == 'RESEARCH')].mlCategory").value("research"));
  }

  @Test
  void echoesOrCreatesRequestIds() throws Exception {
    mvc.perform(get("/auth/config").header("X-Request-ID", "abc12345-test"))
        .andExpect(header().string("X-Request-ID", "abc12345-test"));
    mvc.perform(get("/auth/config").header("X-Request-ID", "bad id with spaces"))
        .andExpect(header().string("X-Request-ID", org.hamcrest.Matchers.not("bad id with spaces")));
  }
}
