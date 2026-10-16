package dev.converge.api.support;

import static com.github.tomakehurst.wiremock.client.WireMock.aResponse;
import static com.github.tomakehurst.wiremock.client.WireMock.okJson;
import static com.github.tomakehurst.wiremock.client.WireMock.post;
import static com.github.tomakehurst.wiremock.client.WireMock.urlPathMatching;

import com.github.tomakehurst.wiremock.WireMockServer;
import java.util.List;
import java.util.Map;
import tools.jackson.databind.json.JsonMapper;

/** Canned responses for Gemini and the ML service. */
public final class ExternalStubs {

  private static final JsonMapper MAPPER = JsonMapper.builder().build();

  private ExternalStubs() {}

  public static final String GEMINI_PATH = "/v1beta/models/.*:generateContent";

  /** Gemini returns {@code resumeJson} (snake_case resume document) as its structured output. */
  public static void geminiReturns(WireMockServer server, Map<String, Object> resumeJson) {
    String text = MAPPER.writeValueAsString(resumeJson);
    Map<String, Object> response =
        Map.of("candidates", List.of(Map.of("content", Map.of("parts", List.of(Map.of("text", text))))));
    server.stubFor(post(urlPathMatching(GEMINI_PATH)).willReturn(okJson(MAPPER.writeValueAsString(response))));
  }

  public static void geminiFails(WireMockServer server, int status) {
    server.stubFor(post(urlPathMatching(GEMINI_PATH)).willReturn(aResponse().withStatus(status)));
  }

  public record Match(long resumeId, double finalScore, int ratingsCount) {}

  /** The ML service ranks these resumes (profile ids) for every project, best first. */
  public static void mlMatches(WireMockServer server, Match... matches) {
    List<Map<String, Object>> list =
        java.util.Arrays.stream(matches)
            .map(
                m ->
                    Map.<String, Object>of(
                        "resume_id", m.resumeId(),
                        "final_score", m.finalScore(),
                        "layer1_capability", Map.of("capability_score", m.finalScore()),
                        "layer2_trust", Map.of("trust_score", 0.6),
                        "ratings", Map.of("ratings_count", m.ratingsCount())))
            .toList();
    server.stubFor(
        post(urlPathMatching("/api/project/match/\\d+/"))
            .willReturn(
                okJson(
                    MAPPER.writeValueAsString(
                        Map.of("project_id", 1, "matches", list, "count", list.size())))));
  }

  public static Map<String, Object> sampleResume() {
    return Map.of(
        "profile", Map.of("name", "Parsed Name", "department", "Computer Science"),
        "skills",
            Map.of(
                "programming_languages", List.of("Java", "Python"),
                "frameworks_libraries", List.of("ReactJS", "Spring"),
                "tools_platforms", List.of("Docker")),
        "experience_level", Map.of("overall", "Intermediate"),
        "projects",
            List.of(Map.of("title", "Chat app", "description", "Realtime chat", "technologies", List.of("React"))),
        "reputation_signals", Map.of("completed_projects", 99, "average_rating", 5));
  }
}
