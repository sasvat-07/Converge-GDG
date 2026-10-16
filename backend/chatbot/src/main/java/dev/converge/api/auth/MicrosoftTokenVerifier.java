package dev.converge.api.auth;

import dev.converge.api.common.ApiException;
import dev.converge.api.common.Strings;
import dev.converge.api.config.ConvergeProperties;
import java.util.List;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.JwtTimestampValidator;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.stereotype.Component;

/**
 * Verifies Microsoft Entra ID (v2.0) ID tokens obtained by the web app with MSAL: signature via the
 * tenant's JWKS, expiry, audience = our client id, issuer of the token's own tenant, and an
 * optional tenant allow-list. Signing keys are fetched lazily and cached by Nimbus.
 */
@Component
public class MicrosoftTokenVerifier {

  private static final Pattern GUID =
      Pattern.compile("^[0-9a-fA-F]{8}-([0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}$");

  private final ConvergeProperties.Microsoft config;
  private volatile JwtDecoder decoder;

  public MicrosoftTokenVerifier(ConvergeProperties properties) {
    this.config = properties.auth().microsoft();
  }

  /** Allows tests to plug in a decoder backed by local keys. */
  void setDecoder(JwtDecoder decoder) {
    this.decoder = decoder;
  }

  public record MicrosoftIdentity(String email, String name, String tenantId, String objectId) {}

  public MicrosoftIdentity verify(String idToken) {
    if (!config.enabled() || Strings.isBlank(config.clientId())) {
      throw ApiException.forbidden("Microsoft sign-in is not enabled on this server");
    }
    Jwt jwt;
    try {
      jwt = decoder().decode(idToken);
    } catch (JwtException e) {
      throw new ApiException(
          HttpStatus.UNAUTHORIZED, "invalid_microsoft_token", "Microsoft sign-in could not be verified");
    }
    String email = Strings.trimToNull(jwt.getClaimAsString("email"));
    if (email == null) email = Strings.trimToNull(jwt.getClaimAsString("preferred_username"));
    if (email == null || !email.contains("@")) {
      throw new ApiException(
          HttpStatus.UNAUTHORIZED, "invalid_microsoft_token", "Your Microsoft account has no e-mail address");
    }
    return new MicrosoftIdentity(
        Strings.normalizeEmail(email),
        jwt.getClaimAsString("name"),
        jwt.getClaimAsString("tid"),
        jwt.getClaimAsString("oid"));
  }

  private JwtDecoder decoder() {
    JwtDecoder d = decoder;
    if (d == null) {
      synchronized (this) {
        if (decoder == null) decoder = buildDecoder();
        d = decoder;
      }
    }
    return d;
  }

  private JwtDecoder buildDecoder() {
    String tenant = Strings.isBlank(config.tenantId()) ? "organizations" : config.tenantId();
    NimbusJwtDecoder nimbus =
        NimbusJwtDecoder.withJwkSetUri(
                "https://login.microsoftonline.com/" + tenant + "/discovery/v2.0/keys")
            .build();
    nimbus.setJwtValidator(validator(config, tenant));
    return nimbus;
  }

  static OAuth2TokenValidator<Jwt> validator(ConvergeProperties.Microsoft config, String tenant) {
    OAuth2TokenValidator<Jwt> audience =
        jwt ->
            jwt.getAudience() != null && jwt.getAudience().contains(config.clientId())
                ? OAuth2TokenValidatorResult.success()
                : failure("Token was issued for another application");

    OAuth2TokenValidator<Jwt> issuerAndTenant =
        jwt -> {
          String tid = jwt.getClaimAsString("tid");
          if (tid == null) return failure("Token has no tenant");
          String expectedIssuer = "https://login.microsoftonline.com/" + tid + "/v2.0";
          if (jwt.getIssuer() == null || !expectedIssuer.equals(jwt.getIssuer().toString())) {
            return failure("Unexpected issuer");
          }
          // A single-tenant configuration only accepts its own directory.
          if (GUID.matcher(tenant).matches() && !tenant.equalsIgnoreCase(tid)) {
            return failure("Account belongs to another organisation");
          }
          List<String> allowed = config.allowedTenantIds();
          if (allowed != null && !allowed.isEmpty()
              && allowed.stream().noneMatch(t -> t.equalsIgnoreCase(tid))) {
            return failure("Account belongs to another organisation");
          }
          return OAuth2TokenValidatorResult.success();
        };

    return new DelegatingOAuth2TokenValidator<>(new JwtTimestampValidator(), audience, issuerAndTenant);
  }

  private static OAuth2TokenValidatorResult failure(String description) {
    return OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token", description, null));
  }
}
