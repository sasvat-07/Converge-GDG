package dev.converge.api.profile;

import dev.converge.api.common.ApiException;
import dev.converge.api.profile.ProfileDtos.MemberProfileView;
import dev.converge.api.project.ProjectMemberRepository;
import dev.converge.api.user.UserSettings;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Read access to other members' profiles and resumes. */
@Service
public class MemberService {

  private final ProfileRepository profiles;
  private final ProfileService profileService;
  private final ResumeFileRepository files;
  private final ResumeJson resumeJson;
  private final ProjectMemberRepository members;

  public MemberService(
      ProfileRepository profiles,
      ProfileService profileService,
      ResumeFileRepository files,
      ResumeJson resumeJson,
      ProjectMemberRepository members) {
    this.profiles = profiles;
    this.profileService = profileService;
    this.files = files;
    this.resumeJson = resumeJson;
    this.members = members;
  }

  @Transactional(readOnly = true)
  public MemberProfileView profile(long viewerId, long userId) {
    Profile p = profiles.findByUserId(userId).orElseThrow(() -> ApiException.notFound("Member"));
    UserSettings settings = profileService.settingsOf(userId);
    ResumeData resume = resumeJson.read(p.getParsedResume());
    long completed =
        members.countCompletedByUserIds(List.of(userId)).stream()
            .mapToLong(r -> ((Number) r[1]).longValue())
            .sum();
    return new MemberProfileView(
        userId,
        MemberDirectory.displayName(p),
        p.getUser().getEmail(),
        p.getYear(),
        p.getDepartment(),
        p.getInstitution(),
        p.getAvailability(),
        p.getBio(),
        p.getGithubUrl(),
        p.getLinkedinUrl(),
        p.getWebsiteUrl(),
        p.getAvatarColor(),
        resume == null ? ResumeData.Skills.empty() : resume.skillsOrEmpty(),
        resume == null || resume.experienceLevel() == null ? null : resume.experienceLevel().overall(),
        resume == null ? null : resume.interests(),
        completed,
        settings.isOpenToCollaborate(),
        files.existsById(p.getId()));
  }

  @Transactional(readOnly = true)
  public ResumeFile resume(long viewerId, long userId) {
    Profile p = profiles.findByUserId(userId).orElseThrow(() -> ApiException.notFound("Member"));
    return files.findById(p.getId()).orElseThrow(() -> ApiException.notFound("Resume"));
  }
}
