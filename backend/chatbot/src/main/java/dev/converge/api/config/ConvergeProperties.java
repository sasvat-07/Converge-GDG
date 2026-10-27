package dev.converge.api.config;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Duration;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;
import org.springframework.util.unit.DataSize;
import org.springframework.validation.annotation.Validated;

/**
 * All application-specific configuration, bound from {@code converge.*}. Every secret is required
 * and has no default, so a misconfigured deployment fails at startup instead of running insecurely.
 * Environment variables bind with relaxed names, e.g. {@code CONVERGE_JWT_SECRET}.
 */
@Validated
@ConfigurationProperties(prefix = "converge")
public record ConvergeProperties(
    @Valid @NotNull Jwt jwt,
    @Valid @DefaultValue Gemini gemini,
    @Valid @DefaultValue Ml ml,
    @Valid @DefaultValue Cors cors,
    @Valid @DefaultValue Auth auth,
    @Valid @DefaultValue Admin admin,
    @Valid @DefaultValue Uploads uploads,
    @Valid @DefaultValue OpenApi openapi) {

  public record Jwt(
      @NotBlank @Size(min = 32, message = "must be at least 32 characters (256 bits)") String secret,
      @DefaultValue("24h") Duration ttl,
      @DefaultValue("converge-api") String issuer) {}

  public record Gemini(
      /* Blank disables AI parsing: uploads are stored and marked FAILED with a clear reason. */
      String apiKey,
      @DefaultValue("gemini-2.5-flash") String model,
      @DefaultValue("https://generativelanguage.googleapis.com") String baseUrl,
      @DefaultValue("90s") Duration timeout,
      @DefaultValue("3") @Min(1) int maxAttempts) {

    public boolean enabled() {
      return apiKey != null && !apiKey.isBlank();
    }
  }

  public record Ml(
      /* Blank disables the ML integration (sync tasks stay queued, suggestions return 503). */
      String baseUrl,
      String serviceToken,
      @DefaultValue("5s") Duration connectTimeout,
      @DefaultValue("30s") Duration readTimeout,
      @DefaultValue("15s") Duration syncInterval,
      @DefaultValue("10") @Min(1) int maxSyncAttempts) {

    public boolean enabled() {
      return baseUrl != null && !baseUrl.isBlank();
    }
  }

  public record Cors(@DefaultValue List<String> allowedOrigins) {}

  public record Auth(
      @DefaultValue("true") boolean passwordLoginEnabled,
      /* Lower-case e-mail domains allowed to sign up, e.g. "snuchennai.edu.in". Empty = any. */
      @DefaultValue List<String> allowedEmailDomains,
      @Valid @DefaultValue Microsoft microsoft,
      @Valid @DefaultValue RateLimit rateLimit) {

    public boolean isDomainAllowed(String email) {
      if (allowedEmailDomains == null || allowedEmailDomains.isEmpty()) return true;
      int at = email.lastIndexOf('@');
      if (at < 0) return false;
      String domain = email.substring(at + 1).toLowerCase();
      return allowedEmailDomains.stream().anyMatch(d -> d.equalsIgnoreCase(domain));
    }
  }

  public record Microsoft(
      @DefaultValue("false") boolean enabled,
      String clientId,
      /* Directory (tenant) id of the campus, or "organizations" to accept any work/school tenant. */
      @DefaultValue("organizations") String tenantId,
      /* When non-empty, only ID tokens whose "tid" is listed are accepted. */
      @DefaultValue List<String> allowedTenantIds) {}

  public record RateLimit(
      @DefaultValue("10") @Min(1) int authRequestsPerMinute,
      @DefaultValue("true") boolean enabled) {}

  public record Admin(
      /* Accounts with these e-mails are promoted to ADMIN at startup, but only once the e-mail
       * has been verified by an identity provider (Microsoft sign-in). */
      @DefaultValue List<String> bootstrapEmails,
      @DefaultValue("false") boolean allowUnverifiedBootstrap) {}

  public record Uploads(@DefaultValue("5MB") DataSize maxResumeSize) {}

  public record OpenApi(
      @DefaultValue("http://localhost:8080") String serverUrl,
      @DefaultValue("Local") String serverDescription) {}
}
