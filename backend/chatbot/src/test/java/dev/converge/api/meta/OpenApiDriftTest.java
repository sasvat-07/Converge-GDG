package dev.converge.api.meta;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

import dev.converge.api.support.IntegrationTest;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

/**
 * The web app's TypeScript types are generated from docs/api/openapi.json. Fail when the API and
 * that file disagree, so they are always regenerated together.
 */
class OpenApiDriftTest extends IntegrationTest {

  static final Path SPEC = Path.of("../../docs/api/openapi.json");

  @Test
  void committedSpecMatchesTheRunningApi() throws Exception {
    JsonNode live = read(mvc.perform(get("/v3/api-docs")).andReturn());
    if (Boolean.getBoolean("updateOpenApi")) {
      Files.writeString(SPEC, json.writerWithDefaultPrettyPrinter().writeValueAsString(live) + "\n");
    }
    JsonNode committed = json.readTree(Files.readString(SPEC));
    // The server URL depends on configuration, not on the API itself.
    ((tools.jackson.databind.node.ObjectNode) live).remove("servers");
    ((tools.jackson.databind.node.ObjectNode) committed).remove("servers");
    assertThat(live)
        .as(
            "docs/api/openapi.json is out of date. Regenerate it with"
                + " `./mvnw test -Dtest=OpenApiDriftTest -DupdateOpenApi=true`, then run"
                + " `npm run api:types` in frontend/.")
        .isEqualTo(committed);
  }
}
