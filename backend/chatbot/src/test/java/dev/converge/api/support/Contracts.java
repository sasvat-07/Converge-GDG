package dev.converge.api.support;

import com.networknt.schema.Schema;
import com.networknt.schema.SchemaRegistry;
import com.networknt.schema.SpecificationVersion;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import tools.jackson.databind.JsonNode;

/** Validates payloads against the shared JSON Schemas in /contracts. */
public final class Contracts {

  private static final Path ROOT = Path.of("../../contracts");
  private static final SchemaRegistry REGISTRY = SchemaRegistry.withDefaultDialect(SpecificationVersion.DRAFT_2020_12);

  private Contracts() {}

  public static List<String> violations(String schemaPath, JsonNode payload) {
    try {
      Schema schema = REGISTRY.getSchema(Files.readString(ROOT.resolve(schemaPath)));
      return schema.validate(payload).stream().map(Object::toString).toList();
    } catch (java.io.IOException e) {
      throw new IllegalStateException("Cannot read contract " + schemaPath, e);
    }
  }
}
