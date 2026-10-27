package dev.converge.api.meta;

import dev.converge.api.profile.Availability;
import dev.converge.api.project.ProjectStatus;
import dev.converge.api.project.ProjectType;
import dev.converge.api.project.Visibility;
import dev.converge.api.request.RequestType;
import dev.converge.api.user.ProfileVisibility;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.Arrays;
import java.util.List;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * The single source of truth for enumerations shared by the web app and the ML service, so a
 * new project type can never exist in one place and be unknown in another.
 */
@RestController
@RequestMapping("/api/meta")
@SecurityRequirements
@Tag(name = "Meta", description = "Shared taxonomies (public)")
public class MetaController {

  public record Option(String value, String label) {}

  public record ProjectTypeOption(String value, String label, String mlCategory) {}

  public record Taxonomy(
      List<ProjectTypeOption> projectTypes,
      List<Option> visibilities,
      List<Option> projectStatuses,
      List<Option> availability,
      List<Option> profileVisibility,
      List<Option> requestTypes) {}

  static final Taxonomy TAXONOMY =
      new Taxonomy(
          Arrays.stream(ProjectType.values())
              .map(t -> new ProjectTypeOption(t.name(), t.label(), t.mlCategory()))
              .toList(),
          List.of(
              new Option(Visibility.PUBLIC.name(), "Public"),
              new Option(Visibility.PRIVATE.name(), "Private")),
          List.of(
              new Option(ProjectStatus.ACTIVE.name(), "Active"),
              new Option(ProjectStatus.COMPLETED.name(), "Completed"),
              new Option(ProjectStatus.ARCHIVED.name(), "Archived")),
          List.of(
              new Option(Availability.LOW.name(), "Low (a few hours a week)"),
              new Option(Availability.MEDIUM.name(), "Medium"),
              new Option(Availability.HIGH.name(), "High (several hours a week)")),
          List.of(
              new Option(ProfileVisibility.CAMPUS.name(), "Everyone on Converge"),
              new Option(ProfileVisibility.TEAMMATES.name(), "Only teammates and people I'm working with")),
          List.of(
              new Option(RequestType.INVITE.name(), "Team invitation"),
              new Option(RequestType.JOIN_REQUEST.name(), "Join request"),
              new Option(RequestType.RATING.name(), "Rating prompt")));

  @GetMapping("/taxonomy")
  @Operation(summary = "Project types, statuses and other shared enumerations")
  public ResponseEntity<Taxonomy> taxonomy() {
    return ResponseEntity.ok()
        .cacheControl(CacheControl.maxAge(java.time.Duration.ofHours(1)).cachePublic())
        .body(TAXONOMY);
  }
}
