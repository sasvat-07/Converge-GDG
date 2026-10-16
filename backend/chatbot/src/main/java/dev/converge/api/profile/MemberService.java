package dev.converge.api.profile;

import dev.converge.api.auth.AuthenticatedUser;
import dev.converge.api.common.ApiException;
import dev.converge.api.common.Relations;
import dev.converge.api.profile.ProfileDtos.MemberProfileView;
import dev.converge.api.project.ProjectMemberRepository;
import dev.converge.api.user.ProfileVisibility;
import dev.converge.api.user.UserSettings;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Read access to other members' profiles and resumes.
 *
 * <ul>
 *   <li>Profiles follow the member's visibility setting: CAMPUS (any signed-in member) or
 *       TEAMMATES (only connected members, see {@link Relations}).
 *   <li>Resumes are only ever available to the member, admins and connected members.
 *   <li>E-mail is shown to connected members only if the member allows it.
 * </ul>
 *
 * Anything the viewer may not see is reported as "not found" so ids cannot be probed.
 */
@Service
public class MemberService {

  private final ProfileRepository profiles;
  private final ProfileService profileService;
  private final ResumeFileRepository files;
  private final ResumeJson resumeJson;
  private final ProjectMemberRepository members;
  private final Relations relations;

  public MemberService(
      ProfileRepository profiles,
      ProfileService profileService,
      ResumeFileRepository files,
      ResumeJson resumeJson,
      ProjectMemberRepository members,
      Relations relations) {
    this.profiles = profiles;
    this.profileService = profileService;
    this.files = files;
    this.resumeJson = resumeJson;
    this.members = members;
    this.relations = relations;
  }

  @Transactional(readOnly = true)
  public MemberProfileView profile(AuthenticatedUser viewer, long userId) {
    Profile p = profiles.findByUserId(userId).orElseThrow(() -> ApiException.notFound("Member"));
    if (p.getUser().isDisabled() && !viewer.isAdmin()) throw ApiException.notFound("Member");
    UserSettings settings = profileService.settingsOf(userId);
    boolean privileged = viewer.id() == userId || viewer.isAdmin();
    boolean connected = privileged || relations.connected(viewer.id(), userId);
    if (!privileged && settings.getProfileVisibility() == ProfileVisibility.TEAMMATES && !connected) {
      throw ApiException.notFound("Member");
    }
    boolean showEmail = privileged || (connected && settings.isShowEmailToTeammates());
    ResumeData resume = resumeJson.read(p.getParsedResume());
    long completed =
        members.countCompletedByUserIds(List.of(userId)).stream()
            .mapToLong(r -> ((Number) r[1]).longValue())
            .sum();
    return new MemberProfileView(
        userId,
        MemberDirectory.displayName(p),
        showEmail ? p.getUser().getEmail() : null,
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
        connected && files.existsById(p.getId()));
  }

  @Transactional(readOnly = true)
  public ResumeFile resume(AuthenticatedUser viewer, long userId) {
    Profile p = profiles.findByUserId(userId).orElseThrow(() -> ApiException.notFound("Member"));
    boolean allowed =
        viewer.id() == userId || viewer.isAdmin() || relations.connected(viewer.id(), userId);
    if (!allowed) throw ApiException.notFound("Resume");
    return files.findById(p.getId()).orElseThrow(() -> ApiException.notFound("Resume"));
  }
}
