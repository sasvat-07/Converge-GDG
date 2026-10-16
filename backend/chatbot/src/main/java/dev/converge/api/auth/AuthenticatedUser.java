package dev.converge.api.auth;

import dev.converge.api.user.Role;

/** Principal stored in the security context for every authenticated request. */
public record AuthenticatedUser(long id, String email, Role role) {

  public boolean isAdmin() {
    return role == Role.ADMIN;
  }
}
