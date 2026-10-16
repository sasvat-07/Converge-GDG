package dev.converge.api.project;

import dev.converge.api.common.CurrentUser;
import dev.converge.api.common.PageResponse;
import dev.converge.api.common.Strings;
import dev.converge.api.project.ProjectDtos.CreateProjectRequest;
import dev.converge.api.project.ProjectDtos.ExploreSort;
import dev.converge.api.project.ProjectDtos.InviteRequest;
import dev.converge.api.project.ProjectDtos.ProjectDetail;
import dev.converge.api.project.ProjectDtos.ProjectSummary;
import dev.converge.api.project.ProjectDtos.Suggestion;
import dev.converge.api.request.RequestDtos.RequestView;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Validated
@RequestMapping("/api/projects")
@Tag(name = "Projects", description = "Create, discover and manage projects")
public class ProjectController {

  private final ProjectService projects;

  public ProjectController(ProjectService projects) {
    this.projects = projects;
  }

  @PostMapping
  @Operation(summary = "Create a project (the caller becomes its owner)")
  public ResponseEntity<ProjectDetail> create(@Valid @RequestBody CreateProjectRequest body) {
    return ResponseEntity.status(HttpStatus.CREATED).body(projects.create(CurrentUser.id(), body));
  }

  @GetMapping("/explore")
  @Operation(summary = "Search public projects")
  public PageResponse<ProjectSummary> explore(
      @RequestParam(required = false) @Size(max = 100) String q,
      @RequestParam(required = false) ProjectType type,
      @RequestParam(required = false) @Size(max = 60) String skill,
      @RequestParam(required = false) @Size(max = 60) String domain,
      @RequestParam(required = false, defaultValue = "ACTIVE") ProjectStatus status,
      @RequestParam(required = false, defaultValue = "NEWEST") ExploreSort sort,
      @RequestParam(defaultValue = "0") @Min(0) int page,
      @RequestParam(defaultValue = "12") @Min(1) @Max(50) int size) {
    return projects.explore(
        new ProjectSearch.Criteria(
            Strings.trimToNull(q), type, Strings.trimToNull(skill), Strings.trimToNull(domain), status, sort),
        page,
        size);
  }

  @GetMapping("/mine")
  @Operation(summary = "Projects I own or belong to")
  public PageResponse<ProjectSummary> mine(
      @RequestParam(required = false) MemberRole role,
      @RequestParam(required = false) ProjectStatus status,
      @RequestParam(defaultValue = "0") @Min(0) int page,
      @RequestParam(defaultValue = "12") @Min(1) @Max(50) int size) {
    return projects.mine(CurrentUser.id(), role, status, page, size);
  }

  @GetMapping("/{id}")
  @Operation(summary = "Project details with its team")
  public ProjectDetail get(@PathVariable long id) {
    return projects.get(CurrentUser.id(), id);
  }

  @PostMapping("/{id}/complete")
  @Operation(
      summary = "Mark a project completed (owner only, idempotent)",
      description = "Creates one rating prompt per pair of team members.")
  public ProjectDetail complete(@PathVariable long id) {
    return projects.complete(CurrentUser.id(), id);
  }

  @PostMapping("/{id}/invites")
  @Operation(summary = "Invite a member by user id or e-mail (owner only)")
  public ResponseEntity<RequestView> invite(
      @PathVariable long id, @Valid @RequestBody InviteRequest body) {
    return ResponseEntity.status(HttpStatus.CREATED).body(projects.invite(CurrentUser.id(), id, body));
  }

  @GetMapping("/{id}/suggestions")
  @Operation(summary = "AI teammate suggestions (owner only)")
  public List<Suggestion> suggestions(
      @PathVariable long id, @RequestParam(defaultValue = "6") @Min(1) @Max(20) int top) {
    return projects.suggestions(CurrentUser.id(), id, top);
  }
}
