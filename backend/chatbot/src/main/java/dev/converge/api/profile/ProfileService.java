package dev.converge.api.profile;

import dev.converge.api.common.ApiException;
import dev.converge.api.common.Strings;
import dev.converge.api.config.ConvergeProperties;
import dev.converge.api.ml.MlSyncKind;
import dev.converge.api.ml.MlSyncService;
import dev.converge.api.profile.ProfileDtos.MeResponse;
import dev.converge.api.profile.ProfileDtos.NotificationSettings;
import dev.converge.api.profile.ProfileDtos.ProfileView;
import dev.converge.api.profile.ProfileDtos.ResumeFileView;
import dev.converge.api.profile.ProfileDtos.SettingsView;
import dev.converge.api.profile.ProfileDtos.UpdateProfileRequest;
import dev.converge.api.profile.ProfileDtos.UpdateSettingsRequest;
import dev.converge.api.profile.ProfileDtos.UpdateSkillsRequest;
import dev.converge.api.profile.ProfileDtos.UserView;
import dev.converge.api.user.User;
import dev.converge.api.user.UserSettings;
import dev.converge.api.user.UserSettingsRepository;
import java.io.IOException;
import java.time.Instant;
import java.util.function.Consumer;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
public class ProfileService {

  private final ProfileRepository profiles;
  private final ResumeFileRepository files;
  private final UserSettingsRepository settingsRepo;
  private final ResumeJson resumeJson;
  private final MlSyncService mlSync;
  private final ApplicationEventPublisher events;
  private final long maxResumeBytes;

  public ProfileService(
      ProfileRepository profiles,
      ResumeFileRepository files,
      UserSettingsRepository settingsRepo,
      ResumeJson resumeJson,
      MlSyncService mlSync,
      ApplicationEventPublisher events,
      ConvergeProperties properties) {
    this.profiles = profiles;
    this.files = files;
    this.settingsRepo = settingsRepo;
    this.resumeJson = resumeJson;
    this.mlSync = mlSync;
    this.events = events;
    this.maxResumeBytes = properties.uploads().maxResumeSize().toBytes();
  }

  // ------------------------------------------------------------------ reads

  @Transactional(readOnly = true)
  public MeResponse me(long userId) {
    Profile profile = profileOf(userId);
    return new MeResponse(userView(profile.getUser()), view(profile), settingsView(settingsOf(userId)));
  }

  @Transactional(readOnly = true)
  public ResumeFile ownResume(long userId) {
    Profile profile = profileOf(userId);
    return files.findById(profile.getId()).orElseThrow(() -> ApiException.notFound("Resume"));
  }

  // ------------------------------------------------------------------ profile edits

  @Transactional
  public ProfileView updateProfile(long userId, UpdateProfileRequest req) {
    Profile p = profileOf(userId);
    apply(req.name(), p::setName);
    apply(req.year(), p::setYear);
    apply(req.department(), p::setDepartment);
    apply(req.institution(), p::setInstitution);
    apply(req.bio(), p::setBio);
    apply(req.githubUrl(), p::setGithubUrl);
    apply(req.linkedinUrl(), p::setLinkedinUrl);
    apply(req.websiteUrl(), p::setWebsiteUrl);
    apply(req.avatarColor(), p::setAvatarColor);
    if (req.availability() != null) p.setAvailability(req.availability());
    p.setUpdatedAt(Instant.now());
    mlSync.enqueue(MlSyncKind.RESUME_UPSERT, p.getId());
    return view(p);
  }

  /** Replace the skill groups the member curated; the rest of the parsed resume is kept. */
  @Transactional
  public ProfileView updateSkills(long userId, UpdateSkillsRequest req) {
    Profile p = profileOf(userId);
    ResumeData current = resumeJson.read(p.getParsedResume());
    if (current == null) current = ResumeData.empty();
    ResumeData updated =
        current
            .withSkills(
                new ResumeData.Skills(
                    req.programmingLanguages(),
                    req.frameworksLibraries(),
                    req.toolsPlatforms(),
                    req.coreCsConcepts(),
                    req.domainSkills()))
            .sanitized();
    p.setParsedResume(resumeJson.write(updated));
    // Hand-entered skills are enough to be matched even if the AI parse never succeeded.
    if (p.getParseStatus() != ParseStatus.PENDING) {
      p.setParseStatus(ParseStatus.PARSED);
      p.setParseError(null);
    }
    p.setUpdatedAt(Instant.now());
    mlSync.enqueue(MlSyncKind.RESUME_UPSERT, p.getId());
    return view(p);
  }

  // ------------------------------------------------------------------ resume file

  @Transactional
  public ProfileView uploadResume(long userId, MultipartFile upload) {
    if (upload == null || upload.isEmpty()) {
      throw ApiException.badRequest("file_required", "Choose a PDF to upload");
    }
    if (upload.getSize() > maxResumeBytes) {
      throw new ApiException(
          HttpStatus.CONTENT_TOO_LARGE,
          "file_too_large",
          "Resumes must be " + (maxResumeBytes / (1024 * 1024)) + " MB or smaller");
    }
    byte[] bytes;
    try {
      bytes = upload.getBytes();
    } catch (IOException e) {
      throw ApiException.badRequest("upload_failed", "The file could not be read");
    }
    if (!PdfText.looksLikePdf(bytes)) {
      throw new ApiException(
          HttpStatus.UNSUPPORTED_MEDIA_TYPE, "not_a_pdf", "Only PDF resumes are supported");
    }
    Profile p = profileOf(userId);
    ResumeFile file = files.findById(p.getId()).orElseGet(ResumeFile::new);
    file.setProfileId(p.getId());
    file.setContent(bytes);
    file.setSizeBytes(bytes.length);
    file.setFilename(cleanFilename(upload.getOriginalFilename()));
    file.setUploadedAt(Instant.now());
    files.save(file);
    markPending(p);
    return view(p);
  }

  @Transactional
  public ProfileView reparse(long userId) {
    Profile p = profileOf(userId);
    if (!files.existsById(p.getId())) {
      throw ApiException.badRequest("no_resume", "Upload a resume first");
    }
    if (p.getParseStatus() == ParseStatus.PENDING) return view(p);
    markPending(p);
    return view(p);
  }

  private void markPending(Profile p) {
    p.setParseStatus(ParseStatus.PENDING);
    p.setParseError(null);
    p.setUpdatedAt(Instant.now());
    events.publishEvent(new ResumeUploadedEvent(p.getId()));
  }

  // ------------------------------------------------------------------ settings

  @Transactional
  public SettingsView updateSettings(long userId, UpdateSettingsRequest req) {
    UserSettings s = settingsOf(userId);
    if (req.openToCollaborate() != null) s.setOpenToCollaborate(req.openToCollaborate());
    if (req.profileVisibility() != null) s.setProfileVisibility(req.profileVisibility());
    if (req.showEmailToTeammates() != null) s.setShowEmailToTeammates(req.showEmailToTeammates());
    if (req.analyticsConsent() != null) s.setAnalyticsConsent(req.analyticsConsent());
    if (req.onboardingDismissed() != null) s.setOnboardingDismissed(req.onboardingDismissed());
    if (req.notifications() != null) {
      var n = req.notifications();
      if (n.invites() != null) s.setNotifyInvites(n.invites());
      if (n.joinRequests() != null) s.setNotifyJoinRequests(n.joinRequests());
      if (n.ratings() != null) s.setNotifyRatings(n.ratings());
      if (n.projectUpdates() != null) s.setNotifyProjectUpdates(n.projectUpdates());
    }
    s.setUpdatedAt(Instant.now());
    return settingsView(s);
  }

  // ------------------------------------------------------------------ helpers

  public Profile profileOf(long userId) {
    return profiles.findByUserId(userId).orElseThrow(() -> ApiException.notFound("Profile"));
  }

  public UserSettings settingsOf(long userId) {
    return settingsRepo.findById(userId).orElseGet(() -> settingsRepo.save(new UserSettings(userId)));
  }

  public ProfileView view(Profile p) {
    ResumeFileView file =
        files
            .findInfoByProfileId(p.getId())
            .map(i -> new ResumeFileView(i.getFilename(), i.getSizeBytes(), i.getUploadedAt()))
            .orElse(null);
    return new ProfileView(
        p.getId(),
        p.getName(),
        p.getYear(),
        p.getDepartment(),
        p.getInstitution(),
        p.getAvailability(),
        p.getBio(),
        p.getGithubUrl(),
        p.getLinkedinUrl(),
        p.getWebsiteUrl(),
        p.getAvatarColor(),
        p.getParseStatus(),
        p.getParseError(),
        p.getParsedAt(),
        resumeJson.read(p.getParsedResume()),
        file,
        p.getUpdatedAt());
  }

  public static UserView userView(User u) {
    return new UserView(u.getId(), u.getEmail(), u.getRole(), u.getAuthProvider(), u.getCreatedAt());
  }

  public static SettingsView settingsView(UserSettings s) {
    return new SettingsView(
        s.isOpenToCollaborate(),
        s.getProfileVisibility(),
        s.isShowEmailToTeammates(),
        s.isAnalyticsConsent(),
        new NotificationSettings(
            s.isNotifyInvites(), s.isNotifyJoinRequests(), s.isNotifyRatings(), s.isNotifyProjectUpdates()),
        s.isOnboardingDismissed());
  }

  private static void apply(String value, Consumer<String> setter) {
    if (value != null) setter.accept(Strings.trimToNull(value));
  }

  private static String cleanFilename(String name) {
    if (name == null || name.isBlank()) return "resume.pdf";
    String base = name.replaceAll("[\\\\/]", "_").replaceAll("[^A-Za-z0-9._ -]", "_").trim();
    return base.length() > 120 ? base.substring(base.length() - 120) : base;
  }
}
