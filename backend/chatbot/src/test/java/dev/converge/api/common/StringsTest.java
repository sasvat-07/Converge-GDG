package dev.converge.api.common;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Arrays;
import java.util.List;
import org.junit.jupiter.api.Test;

class StringsTest {

  @Test
  void cleanTagsTrimsSplitsDedupesAndCaps() {
    assertThat(Strings.cleanTags(List.of(" React ", "react", "AI, ML", "", "  "), 10, 60))
        .containsExactly("React", "AI", "ML");
    assertThat(Strings.cleanTags(List.of("a", "b", "c"), 2, 60)).containsExactly("a", "b");
    assertThat(Strings.cleanTags(List.of("x".repeat(100)), 5, 10)).containsExactly("x".repeat(10));
    assertThat(Strings.cleanTags(null, 5, 10)).isEmpty();
    assertThat(Strings.cleanTags(Arrays.asList("Go", null), 5, 10)).containsExactly("Go");
  }

  @Test
  void normalisesEmailsAndBlanks() {
    assertThat(Strings.normalizeEmail("  Ada@Campus.EDU ")).isEqualTo("ada@campus.edu");
    assertThat(Strings.trimToNull("   ")).isNull();
    assertThat(Strings.trimToNull(" x ")).isEqualTo("x");
  }
}
