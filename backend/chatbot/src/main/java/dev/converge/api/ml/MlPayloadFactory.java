package dev.converge.api.ml;

import dev.converge.api.profile.Profile;
import dev.converge.api.profile.ResumeData;
import dev.converge.api.profile.ResumeJson;
import dev.converge.api.project.Project;
import dev.converge.api.project.ProjectMemberRepository;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Component;
import tools.jackson.databind.node.ObjectNode;

/**
 * Builds the JSON documents the ML service embeds and scores. Profile fields the member entered
 * override what the parser guessed, and trust inputs come from platform history.
 */
@Component
public class MlPayloadFactory {

  private final ResumeJson resumeJson;
  private final ProjectMemberRepository members;

  public MlPayloadFactory(ResumeJson resumeJson, ProjectMemberRepository members) {
    this.resumeJson = resumeJson;
    this.members = members;
  }

  public ObjectNode resume(Profile profile, ResumeData data) {
    ObjectNode root = (ObjectNode) resumeJson.toTree(data == null ? ResumeData.empty() : data);
    ObjectNode basics = root.putObject("profile");
    putIfPresent(basics, "name", profile.getName());
    putIfPresent(basics, "year", profile.getYear());
    putIfPresent(basics, "department", profile.getDepartment());
    putIfPresent(basics, "institution", profile.getInstitution());
    basics.put(
        "availability",
        profile.getAvailability() == null ? "medium" : profile.getAvailability().name().toLowerCase());

    long completed =
        members.countCompletedByUserIds(List.of(profile.getUser().getId())).stream()
            .mapToLong(row -> ((Number) row[1]).longValue())
            .sum();
    ObjectNode reputation = root.putObject("reputation_signals");
    reputation.put("completed_projects", completed);
    reputation.put("dropped_projects", 0);
    return root;
  }

  public Map<String, Object> project(Project project) {
    Map<String, Object> json = new LinkedHashMap<>();
    json.put("title", project.getTitle());
    json.put("description", project.getDescription() == null ? "" : project.getDescription());
    json.put("required_skills", project.getRequiredSkills());
    json.put("preferred_technologies", project.getPreferredTechnologies());
    json.put("domains", project.getDomains());
    // The ML model is tuned per engagement category; the product category travels alongside.
    json.put("project_type", project.getType().mlCategory());
    json.put("project_category", project.getType().name());
    json.put("team_size", 0);
    json.put("created_at", project.getCreatedAt().toString());
    return json;
  }

  private static void putIfPresent(ObjectNode node, String key, String value) {
    if (value != null && !value.isBlank()) node.put(key, value);
  }
}
