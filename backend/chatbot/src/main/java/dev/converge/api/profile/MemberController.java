package dev.converge.api.profile;

import dev.converge.api.common.CurrentUser;
import dev.converge.api.profile.ProfileDtos.MemberProfileView;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
@Tag(name = "Members", description = "Other members' profiles")
public class MemberController {

  private final MemberService members;

  public MemberController(MemberService members) {
    this.members = members;
  }

  @GetMapping("/{userId}")
  @Operation(summary = "A member's profile (subject to their privacy settings)")
  public MemberProfileView profile(@PathVariable long userId) {
    return members.profile(CurrentUser.get(), userId);
  }

  @GetMapping(path = "/{userId}/resume", produces = MediaType.APPLICATION_PDF_VALUE)
  @Operation(summary = "Download a member's resume PDF (self, admins and connected members only)")
  public ResponseEntity<byte[]> resume(@PathVariable long userId) {
    return ResumeDownloads.response(members.resume(CurrentUser.get(), userId));
  }
}
