package dev.converge.api.auth;

import dev.converge.api.common.ApiException;
import java.util.Locale;
import java.util.Set;
import org.springframework.http.HttpStatus;

/** Minimal strength rules (NIST 800-63B style): length, not trivially guessable, not the e-mail. */
final class PasswordPolicy {

  private static final Set<String> COMMON =
      Set.of(
          "password", "password1", "password123", "12345678", "123456789", "1234567890",
          "qwertyuiop", "qwerty123", "iloveyou", "11111111", "abc12345", "letmein123",
          "welcome123", "admin123", "converge", "converge123");

  private PasswordPolicy() {}

  static void check(String password, String email) {
    String lower = password.toLowerCase(Locale.ROOT);
    String local = email == null ? "" : email.toLowerCase(Locale.ROOT).split("@")[0];
    String reason = null;
    if (password.length() < 8) reason = "must be at least 8 characters";
    else if (COMMON.contains(lower)) reason = "is too common";
    else if (!local.isEmpty() && lower.contains(local) && local.length() >= 4) reason = "must not contain your e-mail name";
    else if (password.chars().distinct().count() < 4) reason = "is too repetitive";
    if (reason != null) throw new WeakPassword(reason);
  }

  static final class WeakPassword extends ApiException {
    WeakPassword(String reason) {
      super(HttpStatus.BAD_REQUEST, "weak_password", "Password " + reason);
    }
  }
}
