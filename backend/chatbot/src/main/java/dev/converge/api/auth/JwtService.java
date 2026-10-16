package dev.converge.api.auth;

import dev.converge.api.config.ConvergeProperties;
import dev.converge.api.user.User;
import java.time.Instant;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

@Service
public class JwtService {

  public static final String CLAIM_EMAIL = "email";
  public static final String CLAIM_VERSION = "ver";

  private final JwtEncoder encoder;
  private final ConvergeProperties.Jwt config;

  public JwtService(JwtEncoder encoder, ConvergeProperties properties) {
    this.encoder = encoder;
    this.config = properties.jwt();
  }

  public IssuedToken issue(User user) {
    Instant now = Instant.now();
    Instant expiresAt = now.plus(config.ttl());
    JwtClaimsSet claims =
        JwtClaimsSet.builder()
            .issuer(config.issuer())
            .subject(String.valueOf(user.getId()))
            .issuedAt(now)
            .expiresAt(expiresAt)
            .claim(CLAIM_EMAIL, user.getEmail())
            .claim(CLAIM_VERSION, user.getTokenVersion())
            .build();
    String token =
        encoder
            .encode(
                JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims))
            .getTokenValue();
    return new IssuedToken(token, expiresAt);
  }

  public record IssuedToken(String token, Instant expiresAt) {}
}
