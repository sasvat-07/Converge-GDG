package dev.converge.api.request;

import dev.converge.api.common.CurrentUser;
import dev.converge.api.common.PageResponse;
import dev.converge.api.request.RequestDtos.RequestSummary;
import dev.converge.api.request.RequestDtos.RequestView;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Validated
@RequestMapping("/api/requests")
@Tag(name = "Requests", description = "Invitations, join requests and rating prompts")
public class RequestController {

  private final RequestService requests;

  public RequestController(RequestService requests) {
    this.requests = requests;
  }

  @GetMapping("/incoming")
  @Operation(summary = "Requests addressed to me, newest first")
  public PageResponse<RequestView> incoming(
      @RequestParam(required = false) RequestStatus status,
      @RequestParam(required = false) RequestType type,
      @RequestParam(defaultValue = "0") @Min(0) int page,
      @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
    return requests.incoming(CurrentUser.id(), status, type, page, size);
  }

  @GetMapping("/summary")
  @Operation(summary = "Pending counts for the notification badge")
  public RequestSummary summary() {
    return requests.summary(CurrentUser.id());
  }

  @PostMapping("/{id}/accept")
  public RequestView accept(@PathVariable long id) {
    return requests.accept(CurrentUser.id(), id);
  }

  @PostMapping("/{id}/decline")
  @Operation(summary = "Decline an invitation or dismiss a rating prompt")
  public RequestView decline(@PathVariable long id) {
    return requests.decline(CurrentUser.id(), id);
  }

  @PostMapping("/{id}/cancel")
  @Operation(summary = "Withdraw a request I sent")
  public RequestView cancel(@PathVariable long id) {
    return requests.cancel(CurrentUser.id(), id);
  }
}
