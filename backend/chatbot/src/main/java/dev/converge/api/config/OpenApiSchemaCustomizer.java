package dev.converge.api.config;

import io.swagger.v3.oas.models.media.Schema;
import java.util.ArrayList;
import java.util.Map;
import org.springdoc.core.customizers.OpenApiCustomizer;
import org.springframework.stereotype.Component;

/**
 * Response bodies always serialise every property (null included), so mark them all as required;
 * the ones that can be null carry {@code @Schema(nullable = true)}. This gives generated clients
 * exact types instead of "everything optional". Request bodies keep their validation-derived
 * required lists.
 */
@Component
public class OpenApiSchemaCustomizer implements OpenApiCustomizer {

  @Override
  public void customise(io.swagger.v3.oas.models.OpenAPI openApi) {
    if (openApi.getComponents() == null || openApi.getComponents().getSchemas() == null) return;
    for (Map.Entry<String, Schema> entry : openApi.getComponents().getSchemas().entrySet()) {
      String name = entry.getKey();
      Schema<?> schema = entry.getValue();
      nonNullArrayItems(schema);
      boolean isRequestBody =
          name.endsWith("Request") || name.startsWith("Update") || name.equals("StreamingResponseBody");
      if (isRequestBody || schema.getProperties() == null) continue;
      schema.setRequired(new ArrayList<>(schema.getProperties().keySet()));
    }
  }

  /** A nullable list is still a list of non-null strings; only the list itself may be null. */
  private static void nonNullArrayItems(Schema<?> schema) {
    if (schema.getProperties() == null) return;
    for (Schema<?> property : schema.getProperties().values()) {
      if (property.getItems() != null) property.getItems().setNullable(null);
    }
  }
}
