package dev.converge.api.auth;

import dev.converge.api.profile.Availability;
import dev.converge.api.profile.ProfileDtos.MeResponse;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;

public final class AuthDtos {

  private AuthDtos() {}

  public record RegisterRequest(
      @NotBlank @Email @Size(max = 320) String email,
      @NotBlank @Size(min = 8, max = 128, message = "must be 8 to 128 characters") String password,
      @Size(max = 100) String name,
      @Size(max = 40) String year,
      @Size(max = 100) String department,
      @Size(max = 150) String institution,
      Availability availability) {}

  public record LoginRequest(@NotBlank @Size(max = 320) String email, @NotBlank @Size(max = 128) String password) {}

  /** ID token obtained by the web app from Microsoft Entra ID with MSAL. */
  public record MicrosoftLoginRequest(@NotBlank @Size(max = 20_000) String idToken) {}

  /** {@code newAccount} tells the web app to start onboarding (upload a resume, etc.). */
  public record AuthResponse(String token, Instant expiresAt, boolean newAccount, MeResponse me) {}

  public record MicrosoftConfig(boolean enabled, @Schema(nullable = true) String clientId, @Schema(nullable = true) String tenantId) {}

  /** Public, unauthenticated: lets the sign-in page show the right options. */
  public record AuthConfig(
      boolean passwordLoginEnabled, List<String> allowedEmailDomains, MicrosoftConfig microsoft) {}
}
