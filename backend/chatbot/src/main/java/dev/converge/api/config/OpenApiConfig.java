package dev.converge.api.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.servers.Server;
import java.util.List;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

  @Bean
  OpenAPI convergeOpenApi(ConvergeProperties properties) {
    return new OpenAPI()
        .info(
            new Info()
                .title("Converge API")
                .version("0.2.0")
                .description(
                    "Core API of Converge, the campus collaboration platform: accounts, profiles,"
                        + " resumes, projects, teams and notifications. Errors use RFC 9457"
                        + " problem+json with a stable `code` property.")
                .license(new License().name("MIT").url("https://opensource.org/licenses/MIT")))
        .servers(
            List.of(
                new Server()
                    .url(properties.openapi().serverUrl())
                    .description(properties.openapi().serverDescription())))
        .addSecurityItem(new SecurityRequirement().addList("bearerAuth"))
        .components(
            new Components()
                .addSecuritySchemes(
                    "bearerAuth",
                    new SecurityScheme()
                        .type(SecurityScheme.Type.HTTP)
                        .scheme("bearer")
                        .bearerFormat("JWT")));
  }
}
