package dev.converge.api.profile;

import dev.converge.api.common.CurrentUser;
import dev.converge.api.profile.ProfileDtos.DeleteAccountRequest;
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
import java.time.LocalDate;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

@RestController
@RequestMapping("/api/me")
@Tag(name = "Me", description = "The signed-in member's account, profile, resume and settings")
public class MeController {

  private final ProfileService profiles;
  private final AccountDataService accountData;

  public MeController(ProfileService profiles, AccountDataService accountData) {
    this.profiles = profiles;
    this.accountData = accountData;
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

  @GetMapping("/export")
  @Operation(summary = "Download all my data as a ZIP (account, projects, requests, resume)")
  public ResponseEntity<StreamingResponseBody> export() {
    long userId = CurrentUser.id();
    StreamingResponseBody body = out -> accountData.export(userId, out);
    return ResponseEntity.ok()
        .contentType(MediaType.parseMediaType("application/zip"))
        .header(
            HttpHeaders.CONTENT_DISPOSITION,
            ContentDisposition.attachment()
                .filename("converge-data-" + LocalDate.now() + ".zip")
                .build()
                .toString())
        .header(HttpHeaders.CACHE_CONTROL, "private, no-store")
        .body(body);
  }

  @DeleteMapping
  @Operation(
      summary = "Permanently delete my account",
      description =
          "Requires the account e-mail as confirmation. Owned projects with other members are"
              + " transferred to the longest-standing member; the rest are deleted.")
  public ResponseEntity<Void> deleteAccount(@Valid @RequestBody DeleteAccountRequest body) {
    accountData.delete(CurrentUser.id(), body.confirmEmail());
    return ResponseEntity.noContent().build();
  }
}
