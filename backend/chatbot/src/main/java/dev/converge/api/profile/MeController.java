package dev.converge.api.profile;

import dev.converge.api.common.CurrentUser;
import dev.converge.api.profile.ProfileDtos.MeResponse;
import dev.converge.api.profile.ProfileDtos.ProfileView;
import dev.converge.api.profile.ProfileDtos.SettingsView;
import dev.converge.api.profile.ProfileDtos.UpdateProfileRequest;
import dev.converge.api.profile.ProfileDtos.UpdateSettingsRequest;
import dev.converge.api.profile.ProfileDtos.UpdateSkillsRequest;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/me")
@Tag(name = "Me", description = "The signed-in member's account, profile, resume and settings")
public class MeController {

  private final ProfileService profiles;

  public MeController(ProfileService profiles) {
    this.profiles = profiles;
  }

  @GetMapping
  @Operation(summary = "Current account, profile (with parsed resume) and settings")
  public MeResponse me() {
    return profiles.me(CurrentUser.id());
  }

  @PatchMapping("/profile")
  @Operation(summary = "Update profile fields (null = unchanged, empty string = clear)")
  public ProfileView updateProfile(@Valid @RequestBody UpdateProfileRequest body) {
    return profiles.updateProfile(CurrentUser.id(), body);
  }

  @PutMapping("/skills")
  @Operation(summary = "Replace the skill groups used for matching")
  public ProfileView updateSkills(@Valid @RequestBody UpdateSkillsRequest body) {
    return profiles.updateSkills(CurrentUser.id(), body);
  }

  @PostMapping(path = "/resume", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
  @Operation(
      summary = "Upload or replace the resume PDF",
      description = "Stores the file and starts AI parsing in the background (parseStatus=PENDING).")
  public ResponseEntity<ProfileView> uploadResume(@RequestPart("file") MultipartFile file) {
    return ResponseEntity.status(HttpStatus.ACCEPTED)
        .body(profiles.uploadResume(CurrentUser.id(), file));
  }

  @PostMapping("/resume/reparse")
  @Operation(summary = "Run AI parsing again on the stored resume")
  public ResponseEntity<ProfileView> reparse() {
    return ResponseEntity.status(HttpStatus.ACCEPTED).body(profiles.reparse(CurrentUser.id()));
  }

  @GetMapping(path = "/resume", produces = MediaType.APPLICATION_PDF_VALUE)
  @Operation(summary = "Download my resume PDF")
  public ResponseEntity<byte[]> downloadResume() {
    return ResumeDownloads.response(profiles.ownResume(CurrentUser.id()));
  }

  @GetMapping("/settings")
  public SettingsView settings() {
    return ProfileService.settingsView(profiles.settingsOf(CurrentUser.id()));
  }

  @PatchMapping("/settings")
  @Operation(summary = "Update privacy and notification settings (null = unchanged)")
  public SettingsView updateSettings(@Valid @RequestBody UpdateSettingsRequest body) {
    return profiles.updateSettings(CurrentUser.id(), body);
  }
}
