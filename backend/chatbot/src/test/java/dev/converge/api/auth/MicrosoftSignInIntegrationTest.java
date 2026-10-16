package dev.converge.api.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.nimbusds.jose.JOSEObjectType;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.gen.RSAKeyGenerator;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import dev.converge.api.config.ConvergeProperties;
import dev.converge.api.support.IntegrationTest;
import java.time.Instant;
import java.util.Date;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.test.context.TestPropertySource;

/** Microsoft Entra ID sign-in with ID tokens signed by a local test key instead of Microsoft's. */
@TestPropertySource(
    properties = {
      "converge.auth.microsoft.enabled=true",
      "converge.auth.microsoft.client-id=test-client-id",
      "converge.auth.microsoft.tenant-id=11111111-1111-1111-1111-111111111111",
      "converge.auth.allowed-email-domains=campus.edu",
      "converge.admin.bootstrap-emails=boss@campus.edu",
    })
class MicrosoftSignInIntegrationTest extends IntegrationTest {

  static final String TENANT = "11111111-1111-1111-1111-111111111111";
  static RSAKey key;

  @Autowired MicrosoftTokenVerifier verifier;
  @Autowired ConvergeProperties properties;

  @BeforeAll
  static void generateKey() throws Exception {
    key = new RSAKeyGenerator(2048).keyID("test").generate();
  }

  @BeforeEach
  void useTestKeys() throws Exception {
    NimbusJwtDecoder decoder = NimbusJwtDecoder.withPublicKey(key.toRSAPublicKey()).build();
    decoder.setJwtValidator(MicrosoftTokenVerifier.validator(properties.auth().microsoft(), TENANT));
    verifier.setDecoder(decoder);
  }

  static String idToken(String email, String tenant, String audience, Instant expires) throws Exception {
    JWTClaimsSet claims =
        new JWTClaimsSet.Builder()
            .issuer("https://login.microsoftonline.com/" + tenant + "/v2.0")
            .audience(audience)
            .subject("sub-" + email)
            .claim("tid", tenant)
            .claim("oid", "oid-" + email)
            .claim("preferred_username", email)
            .claim("name", "Ms " + email.substring(0, email.indexOf('@')))
            .issueTime(new Date())
            .expirationTime(Date.from(expires))
            .build();
    SignedJWT jwt =
        new SignedJWT(new JWSHeader.Builder(JWSAlgorithm.RS256).keyID("test").type(JOSEObjectType.JWT).build(), claims);
    jwt.sign(new RSASSASigner(key));
    return jwt.serialize();
  }

  private String valid(String email) throws Exception {
    return idToken(email, TENANT, "test-client-id", Instant.now().plusSeconds(600));
  }

  @Test
  void firstSignInCreatesAVerifiedAccountAndLaterSignInsReuseIt() throws Exception {
    mvc.perform(jsonBody(post("/auth/microsoft"), Map.of("idToken", valid("New.Student@campus.edu"))))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.newAccount").value(true))
        .andExpect(jsonPath("$.me.user.email").value("new.student@campus.edu"))
        .andExpect(jsonPath("$.me.user.authProvider").value("MICROSOFT"))
        .andExpect(jsonPath("$.me.profile.name").value("Ms New.Student"));
    mvc.perform(jsonBody(post("/auth/microsoft"), Map.of("idToken", valid("new.student@campus.edu"))))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.newAccount").value(false));
  }

  @Test
  void linksAnExistingPasswordAccount() throws Exception {
    register("linked@campus.edu");
    mvc.perform(jsonBody(post("/auth/microsoft"), Map.of("idToken", valid("linked@campus.edu"))))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.newAccount").value(false))
        .andExpect(jsonPath("$.me.user.authProvider").value("MICROSOFT"));
  }

  @Test
  void rejectsTokensForOtherAppsTenantsOrExpired() throws Exception {
    String otherAudience = idToken("x@campus.edu", TENANT, "someone-else", Instant.now().plusSeconds(600));
    String otherTenant =
        idToken("x@campus.edu", "22222222-2222-2222-2222-222222222222", "test-client-id", Instant.now().plusSeconds(600));
    String expired = idToken("x@campus.edu", TENANT, "test-client-id", Instant.now().minusSeconds(600));
    for (String token : List.of(otherAudience, otherTenant, expired)) {
      mvc.perform(jsonBody(post("/auth/microsoft"), Map.of("idToken", token)))
          .andExpect(status().isUnauthorized())
          .andExpect(jsonPath("$.code").value("invalid_microsoft_token"));
    }
  }

  @Test
  void enforcesTheCampusDomainForEverySignUpPath() throws Exception {
    mvc.perform(jsonBody(post("/auth/microsoft"), Map.of("idToken", valid("someone@gmail.com"))))
        .andExpect(status().isForbidden());
    mvc.perform(
            jsonBody(post("/auth/register"), Map.of("email", "someone@gmail.com", "password", STRONG_PASSWORD)))
        .andExpect(status().isForbidden());
  }

  @Test
  void bootstrapPromotesOnlyProviderVerifiedAdminEmails() throws Exception {
    // A password account cannot claim the admin e-mail…
    register("boss@campus.edu");
    assertThat(jdbc.queryForObject("select role from users where email = 'boss@campus.edu'", String.class))
        .isEqualTo("USER");
    // …but the real owner signing in with Microsoft verifies it and is promoted.
    mvc.perform(jsonBody(post("/auth/microsoft"), Map.of("idToken", valid("boss@campus.edu"))))
        .andExpect(status().isOk());
    assertThat(jdbc.queryForObject("select role from users where email = 'boss@campus.edu'", String.class))
        .isEqualTo("ADMIN");
    assertThat(jdbc.queryForObject("select count(*) from admin_audit_log where action = 'ADMIN_PROMOTED'", Long.class))
        .isEqualTo(1L);
  }
}
