package dev.converge.api.ml;

import dev.converge.api.config.ConvergeProperties;
import dev.converge.api.config.RequestIdFilter;
import java.net.http.HttpClient;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import tools.jackson.databind.JsonNode;

/**
 * HTTP client for the Django ML service. Every call has connect/read timeouts and sends the shared
 * service token; failures surface as {@link MlException} so callers decide whether to retry.
 */
@Component
public class MlClient {

  public static final String SERVICE_TOKEN_HEADER = "X-Service-Token";

  private final ConvergeProperties.Ml config;
  private final RestClient client;

  public MlClient(ConvergeProperties properties) {
    this.config = properties.ml();
    if (!config.enabled()) {
      this.client = null;
      return;
    }
    HttpClient http = HttpClient.newBuilder()
            .version(HttpClient.Version.HTTP_1_1)
            .connectTimeout(config.connectTimeout()).build();
    JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(http);
    factory.setReadTimeout(config.readTimeout());
    RestClient.Builder b =
        RestClient.builder()
            .baseUrl(stripTrailingSlash(config.baseUrl()))
            .requestFactory(factory)
            .requestInterceptor(
                (request, body, execution) -> {
                  request.getHeaders().set(RequestIdFilter.HEADER, RequestIdFilter.currentOrNew());
                  return execution.execute(request, body);
                });
    if (config.serviceToken() != null && !config.serviceToken().isBlank()) {
      b.defaultHeader(SERVICE_TOKEN_HEADER, config.serviceToken());
    }
    this.client = b.build();
  }

  public boolean isEnabled() {
    return client != null;
  }

  public void upsertResume(long resumeId, long userId, JsonNode resumeJson) {
    post("/api/resume/json/", Map.of("resume_id", resumeId, "user_id", userId, "resume_json", resumeJson));
  }

  public void upsertProject(long projectId, Map<String, Object> parsedJson) {
    post("/api/project/embed/", Map.of("project_id", projectId, "parsed_json", parsedJson));
  }

  public void deleteResume(long resumeId) {
    delete("/api/resume/" + resumeId + "/");
  }

  public void deleteProject(long projectId) {
    delete("/api/project/" + projectId + "/");
  }

  /** Ranked candidates for a project, best first. */
  public List<MlMatch> match(long projectId, int top) {
    JsonNode body =
        call(
            () ->
                requireClient()
                    .post()
                    .uri("/api/project/match/{id}/?top={top}", projectId, top)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of())
                    .retrieve()
                    .body(JsonNode.class));
    List<MlMatch> matches = new ArrayList<>();
    if (body == null || !body.path("matches").isArray()) return matches;
    for (JsonNode m : body.path("matches")) {
      matches.add(
          new MlMatch(
              m.path("resume_id").asLong(),
              m.path("final_score").asDouble(),
              m.path("layer1_capability").path("capability_score").asDouble(),
              m.path("layer2_trust").path("trust_score").asDouble(),
              m.path("ratings").path("ratings_count").asInt(0)));
    }
    return matches;
  }

  public boolean isHealthy() {
    if (client == null) return false;
    try {
      client.get().uri("/health").retrieve().toBodilessEntity();
      return true;
    } catch (RestClientException e) {
      return false;
    }
  }

  private void post(String path, Object payload) {
    call(
        () ->
            requireClient()
                .post()
                .uri(path)
                .contentType(MediaType.APPLICATION_JSON)
                .body(payload)
                .retrieve()
                .toBodilessEntity());
  }

  private void delete(String path) {
    try {
      call(() -> requireClient().delete().uri(path).retrieve().toBodilessEntity());
    } catch (MlException e) {
      if (e.status() != null && e.status().value() == 404) return; // already gone
      throw e;
    }
  }

  private RestClient requireClient() {
    if (client == null) throw new MlException("ML service is not configured", null);
    return client;
  }

  private <T> T call(java.util.function.Supplier<T> request) {
    try {
      return request.get();
    } catch (HttpClientErrorException e) {
      throw new MlException("ML service rejected the request: " + e.getStatusCode(), e.getStatusCode());
    } catch (org.springframework.web.client.HttpServerErrorException e) {
      throw new MlException("ML service error: " + e.getStatusCode(), e.getStatusCode());
    } catch (RestClientException e) {
      throw new MlException("ML service unreachable: " + e.getMessage(), null);
    }
  }

  private static String stripTrailingSlash(String url) {
    return url.endsWith("/") ? url.substring(0, url.length() - 1) : url;
  }

  public record MlMatch(
      long resumeId, double finalScore, double capabilityScore, double trustScore, int ratingsCount) {}

  public static class MlException extends RuntimeException {
    private final HttpStatusCode status;

    public MlException(String message, HttpStatusCode status) {
      super(message);
      this.status = status;
    }

    public HttpStatusCode status() {
      return status;
    }
  }
}
