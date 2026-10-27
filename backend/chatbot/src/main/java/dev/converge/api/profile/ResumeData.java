package dev.converge.api.profile;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import dev.converge.api.common.Strings;
import io.swagger.v3.oas.annotations.media.Schema;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Structured resume produced by the AI parser and editable by the member. Stored as snake_case
 * JSON (see {@link ResumeJson}), which is also the format the ML service reads. It deliberately
 * has no reputation fields: trust signals come from platform history, never from the resume.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record ResumeData(
    @Schema(nullable = true) Basics profile,
    @Schema(nullable = true) Skills skills,
    @Schema(nullable = true) ExperienceLevel experienceLevel,
    @Schema(nullable = true) List<PastProject> projects,
    @Schema(nullable = true) Interests interests,
    @Schema(nullable = true) OpenSource openSource,
    @Schema(nullable = true) Achievements achievements) {

  private static final int MAX_ITEMS = 40;
  private static final int MAX_TAG = 80;
  private static final int MAX_TEXT = 600;

  @JsonIgnoreProperties(ignoreUnknown = true)
  public record Basics(@Schema(nullable = true) String name, @Schema(nullable = true) String year, @Schema(nullable = true) String department, @Schema(nullable = true) String institution) {}

  @JsonIgnoreProperties(ignoreUnknown = true)
  public record Skills(
      @Schema(nullable = true) List<String> programmingLanguages,
      @Schema(nullable = true) List<String> frameworksLibraries,
      @Schema(nullable = true) List<String> toolsPlatforms,
      @Schema(nullable = true) List<String> coreCsConcepts,
      @Schema(nullable = true) List<String> domainSkills) {

    public static Skills empty() {
      return new Skills(List.of(), List.of(), List.of(), List.of(), List.of());
    }

    /** Every skill across groups, de-duplicated case-insensitively. */
    public List<String> all() {
      List<String> merged = new ArrayList<>();
      for (List<String> group :
          List.of(
              nn(programmingLanguages),
              nn(frameworksLibraries),
              nn(toolsPlatforms),
              nn(coreCsConcepts),
              nn(domainSkills))) {
        merged.addAll(group);
      }
      return Strings.cleanTags(merged, 500, MAX_TAG);
    }

    Skills clean() {
      return new Skills(
          tags(programmingLanguages),
          tags(frameworksLibraries),
          tags(toolsPlatforms),
          tags(coreCsConcepts),
          tags(domainSkills));
    }
  }

  @JsonIgnoreProperties(ignoreUnknown = true)
  public record ExperienceLevel(@Schema(nullable = true) String overall, @Schema(nullable = true) Map<String, String> byDomain) {}

  @JsonIgnoreProperties(ignoreUnknown = true)
  public record PastProject(
      @Schema(nullable = true) String title,
      @Schema(nullable = true) String description,
      @Schema(nullable = true) List<String> technologies,
      @Schema(nullable = true) String domain,
      @Schema(nullable = true) String role,
      @Schema(nullable = true) String completionStatus) {}

  @JsonIgnoreProperties(ignoreUnknown = true)
  public record Interests(
      @Schema(nullable = true) List<String> technical, @Schema(nullable = true) List<String> problemDomains, @Schema(nullable = true) List<String> learningGoals) {}

  @JsonIgnoreProperties(ignoreUnknown = true)
  public record OpenSource(@Schema(nullable = true) String experience, @Schema(nullable = true) List<String> technologies, @Schema(nullable = true) Integer contributions) {}

  @JsonIgnoreProperties(ignoreUnknown = true)
  public record Achievements(
      @Schema(nullable = true) List<String> hackathons, @Schema(nullable = true) List<String> certifications, @Schema(nullable = true) List<String> awards) {}

  public static ResumeData empty() {
    return new ResumeData(null, Skills.empty(), null, List.of(), null, null, null);
  }

  public ResumeData withSkills(Skills newSkills) {
    return new ResumeData(
        profile, newSkills, experienceLevel, projects, interests, openSource, achievements);
  }

  public Skills skillsOrEmpty() {
    return skills == null ? Skills.empty() : skills;
  }

  /** Clamp sizes and trim strings so a hostile or runaway parse cannot bloat storage or the UI. */
  public ResumeData sanitized() {
    String overall = experienceLevel == null ? null : level(experienceLevel.overall());
    Map<String, String> byDomain = new LinkedHashMap<>();
    if (experienceLevel != null && experienceLevel.byDomain() != null) {
      experienceLevel.byDomain().forEach(
          (k, v) -> {
            if (byDomain.size() < 12 && k != null && level(v) != null) {
              byDomain.put(text(k, 40), level(v));
            }
          });
    }
    List<PastProject> cleanProjects = new ArrayList<>();
    for (PastProject p : nn(projects)) {
      if (p == null || cleanProjects.size() >= 15) continue;
      cleanProjects.add(
          new PastProject(
              text(p.title(), 200),
              text(p.description(), MAX_TEXT),
              tags(p.technologies()),
              text(p.domain(), 80),
              text(p.role(), 80),
              text(p.completionStatus(), 20)));
    }
    return new ResumeData(
        profile == null
            ? null
            : new Basics(
                text(profile.name(), 100),
                text(profile.year(), 40),
                text(profile.department(), 100),
                text(profile.institution(), 150)),
        skillsOrEmpty().clean(),
        overall == null && byDomain.isEmpty() ? null : new ExperienceLevel(overall, byDomain),
        cleanProjects,
        interests == null
            ? null
            : new Interests(
                tags(interests.technical()),
                tags(interests.problemDomains()),
                tags(interests.learningGoals())),
        openSource == null
            ? null
            : new OpenSource(
                text(openSource.experience(), 20),
                tags(openSource.technologies()),
                openSource.contributions() == null
                    ? null
                    : Math.max(0, Math.min(openSource.contributions(), 100_000))),
        achievements == null
            ? null
            : new Achievements(
                texts(achievements.hackathons()),
                texts(achievements.certifications()),
                texts(achievements.awards())));
  }

  private static String level(String v) {
    if (v == null) return null;
    String l = v.trim().toLowerCase();
    return switch (l) {
      case "beginner", "intermediate", "advanced" -> l;
      default -> null;
    };
  }

  private static List<String> tags(List<String> list) {
    return Strings.cleanTags(list, MAX_ITEMS, MAX_TAG);
  }

  private static List<String> texts(List<String> list) {
    List<String> out = new ArrayList<>();
    for (String s : nn(list)) {
      String t = text(s, 200);
      if (t != null && out.size() < 20) out.add(t);
    }
    return out;
  }

  private static String text(String s, int max) {
    String t = Strings.trimToNull(s);
    if (t == null) return null;
    return t.length() > max ? t.substring(0, max).trim() : t;
  }

  private static <T> List<T> nn(List<T> list) {
    return list == null ? List.of() : list;
  }
}
