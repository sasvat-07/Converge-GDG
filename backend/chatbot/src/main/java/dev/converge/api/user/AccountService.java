package dev.converge.api.user;

import dev.converge.api.common.ApiException;
import dev.converge.api.common.Strings;
import dev.converge.api.profile.Availability;
import dev.converge.api.profile.Profile;
import dev.converge.api.profile.ProfileRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Creates accounts with their profile and settings rows, which always exist together. */
@Service
public class AccountService {

  private final UserRepository users;
  private final ProfileRepository profiles;
  private final UserSettingsRepository settings;

  public AccountService(
      UserRepository users, ProfileRepository profiles, UserSettingsRepository settings) {
    this.users = users;
    this.profiles = profiles;
    this.settings = settings;
  }

  public record ProfileSeed(
      String name, String year, String department, String institution, Availability availability) {

    public static ProfileSeed named(String name) {
      return new ProfileSeed(name, null, null, null, null);
    }
  }

  @Transactional
  public User create(String email, String passwordHash, AuthProvider provider, ProfileSeed seed) {
    String normalized = Strings.normalizeEmail(email);
    if (users.existsByEmail(normalized)) {
      throw ApiException.conflict("email_taken", "An account with this e-mail already exists");
    }
    User user = new User();
    user.setEmail(normalized);
    user.setPasswordHash(passwordHash);
    user.setAuthProvider(provider);
    users.save(user);

    Profile profile = new Profile(user);
    if (seed != null) {
      profile.setName(Strings.trimToNull(seed.name()));
      profile.setYear(Strings.trimToNull(seed.year()));
      profile.setDepartment(Strings.trimToNull(seed.department()));
      profile.setInstitution(Strings.trimToNull(seed.institution()));
      profile.setAvailability(seed.availability());
    }
    profiles.save(profile);
    settings.save(new UserSettings(user.getId()));
    return user;
  }
}
