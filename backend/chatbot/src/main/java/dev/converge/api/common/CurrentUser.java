package dev.converge.api.common;

import dev.converge.api.auth.AuthenticatedUser;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

/** Access to the authenticated principal set by the JWT authentication converter. */
public final class CurrentUser {

  private CurrentUser() {}

  public static AuthenticatedUser get() {
    Authentication auth = SecurityContextHolder.getContext().getAuthentication();
    if (auth != null && auth.getPrincipal() instanceof AuthenticatedUser user) {
      return user;
    }
    throw new ApiException(HttpStatus.UNAUTHORIZED, "unauthenticated", "Authentication required");
  }

  public static long id() {
    return get().id();
  }
}
