package dev.converge.api.profile;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

class ResumeDataTest {

  private final ResumeJson codec = new ResumeJson();

  @Test
  void readsSnakeCaseIgnoringUnknownAndLegacyFields() {
    ResumeData data =
        codec.read(
            """
            {"skills": {"programming_languages": ["Java"], "frameworks_libraries": ["React"]},
             "experience_level": {"overall": "advanced"},
             "reputation_signals": {"completed_projects": 50},
             "something_new": true}
            """);
    assertThat(data.skills().programmingLanguages()).containsExactly("Java");
    assertThat(data.experienceLevel().overall()).isEqualTo("advanced");
    assertThat(codec.write(data)).doesNotContain("reputation_signals").contains("programming_languages");
  }

  @Test
  void sanitisingClampsAndNormalises() {
    ResumeData messy =
        new ResumeData(
            new ResumeData.Basics("  Ada  ", null, "x".repeat(500), null),
            new ResumeData.Skills(List.of("Java", "java", "Go, Rust"), null, null, null, null),
            new ResumeData.ExperienceLevel("EXPERT", Map.of("web_dev", "Beginner", "junk", "wizard")),
            java.util.Collections.nCopies(30, new ResumeData.PastProject("P", "d", List.of("x"), null, null, null)),
            null,
            new ResumeData.OpenSource("active", List.of(), -5),
            null);
    ResumeData clean = messy.sanitized();
    assertThat(clean.profile().name()).isEqualTo("Ada");
    assertThat(clean.profile().department()).hasSize(100);
    assertThat(clean.skills().programmingLanguages()).containsExactly("Java", "Go", "Rust");
    assertThat(clean.experienceLevel().overall()).isNull();
    assertThat(clean.experienceLevel().byDomain()).containsOnly(Map.entry("web_dev", "beginner"));
    assertThat(clean.projects()).hasSize(15);
    assertThat(clean.openSource().contributions()).isZero();
  }

  @Test
  void allSkillsMergesGroups() {
    var skills = new ResumeData.Skills(List.of("Java"), List.of("java", "React"), null, List.of("OS"), null);
    assertThat(skills.all()).containsExactly("Java", "React", "OS");
  }

  @Test
  void pdfMagicBytesAreChecked() {
    assertThat(PdfText.looksLikePdf("%PDF-1.7".getBytes())).isTrue();
    assertThat(PdfText.looksLikePdf("<html>".getBytes())).isFalse();
    assertThat(PdfText.looksLikePdf(new byte[2])).isFalse();
  }
}
