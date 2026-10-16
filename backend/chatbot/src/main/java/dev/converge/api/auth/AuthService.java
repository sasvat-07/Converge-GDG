package dev.converge.api.auth;

import dev.converge.api.auth.AuthDtos.AuthResponse;
import dev.converge.api.auth.AuthDtos.LoginRequest;
import dev.converge.api.auth.AuthDtos.RegisterRequest;
import dev.converge.api.common.ApiException;
import dev.converge.api.common.Strings;
import dev.converge.api.config.ConvergeProperties;
import dev.converge.api.profile.ProfileService;
import dev.converge.api.user.AccountService;
import dev.converge.api.user.AccountService.ProfileSeed;
import dev.converge.api.user.AuthProvider;
import dev.converge.api.user.User;
import dev.converge.api.user.UserRepository;
import java.time.Instant;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

  private final UserRepository users;
  private final AccountService accounts;
  private final PasswordEncoder passwordEncoder;
  private final JwtService jwt;
  private final ProfileService profiles;
  private final ConvergeProperties.Auth config;

  public AuthService(
      UserRepository users,
      AccountService accounts,
      PasswordEncoder passwordEncoder,
      JwtService jwt,
      ProfileService profiles,
      ConvergeProperties properties) {
    this.users = users;
    this.accounts = accounts;
    this.passwordEncoder = passwordEncoder;
    this.jwt = jwt;
    this.profiles = profiles;
    this.config = properties.auth();
  }

  @Transactional
  public AuthResponse register(RegisterRequest req) {
    if (!config.passwordLoginEnabled()) {
      throw ApiException.forbidden("Password sign-up is disabled; sign in with Microsoft instead");
    }
    User user =
        accounts.create(
            req.email(),
            passwordEncoder.encode(req.password()),
            AuthProvider.PASSWORD,
            new ProfileSeed(req.name(), req.year(), req.department(), req.institution(), req.availability()));
    return respond(user, true);
  }

  @Transactional
  public AuthResponse login(LoginRequest req) {
    if (!config.passwordLoginEnabled()) {
      throw ApiException.forbidden("Password sign-in is disabled; sign in with Microsoft instead");
    }
    User user = users.findByEmail(Strings.normalizeEmail(req.email())).orElse(null);
    if (user == null
        || user.getPasswordHash() == null
        || !passwordEncoder.matches(req.password(), user.getPasswordHash())) {
      throw new ApiException(HttpStatus.UNAUTHORIZED, "invalid_credentials", "Invalid e-mail or password");
    }
    if (user.isDisabled()) {
      throw ApiException.forbidden("This account has been disabled");
    }
    return respond(user, false);
  }

  AuthResponse respond(User user, boolean newAccount) {
    user.setLastLoginAt(Instant.now());
    JwtService.IssuedToken token = jwt.issue(user);
    return new AuthResponse(token.token(), token.expiresAt(), newAccount, profiles.me(user.getId()));
  }
}
