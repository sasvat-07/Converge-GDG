package dev.converge.api.auth;

import dev.converge.api.user.User;
import dev.converge.api.user.UserRepository;
import java.util.List;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException;
import org.springframework.stereotype.Component;

/**
 * Turns a valid signature into an authenticated user, but only if the account still exists, is
 * not disabled, and the token's version matches (so deleting an account or "log out everywhere"
 * revokes outstanding tokens immediately).
 */
@Component
public class UserJwtAuthenticationConverter implements Converter<Jwt, AbstractAuthenticationToken> {

  private final UserRepository users;

  public UserJwtAuthenticationConverter(UserRepository users) {
    this.users = users;
  }

  @Override
  public AbstractAuthenticationToken convert(Jwt jwt) {
    long userId;
    try {
      userId = Long.parseLong(jwt.getSubject());
    } catch (NumberFormatException e) {
      throw new InvalidBearerTokenException("Unsupported token");
    }
    User user =
        users.findById(userId).orElseThrow(() -> new InvalidBearerTokenException("Unknown account"));
    Number version = jwt.getClaim(JwtService.CLAIM_VERSION);
    if (user.isDisabled() || version == null || version.intValue() != user.getTokenVersion()) {
      throw new InvalidBearerTokenException("Token revoked");
    }
    AuthenticatedUser principal = new AuthenticatedUser(user.getId(), user.getEmail(), user.getRole());
    var authorities = List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole().name()));
    return new UsernamePasswordAuthenticationToken(principal, jwt, authorities);
  }
}
