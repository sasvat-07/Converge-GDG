package dev.converge.api.project;

import static org.assertj.core.api.Assertions.assertThat;

import dev.converge.api.config.ConvergeProperties;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.Test;

class TaxonomyAndSearchTest {

  @Test
  void everyProjectTypeMapsToACategoryTheMlModelKnows() {
    Set<String> known = Set.of("hackathon", "research", "startup", "open_source");
    for (ProjectType type : ProjectType.values()) {
      assertThat(known).as(type.name()).contains(type.mlCategory());
      assertThat(type.label()).isNotBlank();
    }
  }

  @Test
  void likePatternsAreEscaped() {
    assertThat(ProjectSearch.escapeLike("100%_done\\")).isEqualTo("100\\%\\_done\\\\");
  }

  @Test
  void domainAllowListIsCaseInsensitiveAndOptional() {
    var open = new ConvergeProperties.Auth(true, List.of(), null, null);
    var campus = new ConvergeProperties.Auth(true, List.of("snuchennai.edu.in"), null, null);
    assertThat(open.isDomainAllowed("anyone@gmail.com")).isTrue();
    assertThat(campus.isDomainAllowed("ada@SNUChennai.edu.in")).isTrue();
    assertThat(campus.isDomainAllowed("ada@gmail.com")).isFalse();
    assertThat(campus.isDomainAllowed("ada@evil-snuchennai.edu.in")).isFalse();
  }
}
