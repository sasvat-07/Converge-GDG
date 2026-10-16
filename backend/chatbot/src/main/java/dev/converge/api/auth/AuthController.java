package dev.converge.api.auth;

import dev.converge.api.auth.AuthDtos.AuthConfig;
import dev.converge.api.auth.AuthDtos.AuthResponse;
import dev.converge.api.auth.AuthDtos.LoginRequest;
import dev.converge.api.auth.AuthDtos.MicrosoftConfig;
import dev.converge.api.auth.AuthDtos.MicrosoftLoginRequest;
import dev.converge.api.auth.AuthDtos.RegisterRequest;
import dev.converge.api.config.ConvergeProperties;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/auth")
@SecurityRequirements
@Tag(name = "Authentication")
public class AuthController {

  private final AuthService auth;
  private final ConvergeProperties.Auth config;

  public AuthController(AuthService auth, ConvergeProperties properties) {
    this.auth = auth;
    this.config = properties.auth();
  }

  @GetMapping("/config")
  @Operation(summary = "Which sign-in methods this server offers")
  public AuthConfig config() {
    var ms = config.microsoft();
    return new AuthConfig(
        config.passwordLoginEnabled(),
        config.allowedEmailDomains(),
        new MicrosoftConfig(ms.enabled(), ms.enabled() ? ms.clientId() : null, ms.enabled() ? ms.tenantId() : null));
  }

  @PostMapping("/register")
  @Operation(summary = "Create an account with e-mail and password")
  public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest body) {
    return ResponseEntity.status(HttpStatus.CREATED).body(auth.register(body));
  }

  @PostMapping("/microsoft")
  @Operation(
      summary = "Sign in with a Microsoft (campus) account",
      description =
          "Exchanges a Microsoft Entra ID token obtained with MSAL for a Converge token. Creates the"
              + " account on first sign-in; newAccount=true tells the app to start onboarding.")
  public AuthResponse microsoft(@Valid @RequestBody MicrosoftLoginRequest body) {
    return auth.microsoft(body);
  }

  @PostMapping("/login")
  @Operation(summary = "Sign in with e-mail and password")
  public AuthResponse login(@Valid @RequestBody LoginRequest body) {
    return auth.login(body);
  }
}
