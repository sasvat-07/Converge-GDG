package dev.converge.api.user;

/** How the account proves its identity. MICROSOFT accounts have a provider-verified e-mail. */
public enum AuthProvider {
  PASSWORD,
  MICROSOFT
}
