package dev.converge.api.profile;

import com.fasterxml.jackson.annotation.JsonInclude;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.PropertyNamingStrategies;
import tools.jackson.databind.json.JsonMapper;

/**
 * Converts {@link ResumeData} to and from its storage format: snake_case JSON, shared with the
 * Gemini response schema and the ML service. The public API uses the normal camelCase mapper.
 */
@Component
public class ResumeJson {

  private final JsonMapper mapper =
      JsonMapper.builder()
          .propertyNamingStrategy(PropertyNamingStrategies.SNAKE_CASE)
          .changeDefaultPropertyInclusion(
              v -> v.withValueInclusion(JsonInclude.Include.NON_NULL))
          .build();

  public ResumeData read(String json) {
    if (json == null || json.isBlank()) return null;
    return mapper.readValue(json, ResumeData.class);
  }

  public String write(ResumeData data) {
    return mapper.writeValueAsString(data);
  }

  public JsonNode toTree(ResumeData data) {
    return mapper.valueToTree(data);
  }
}
