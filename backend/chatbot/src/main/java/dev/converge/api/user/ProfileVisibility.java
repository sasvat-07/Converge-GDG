package dev.converge.api.user;

/** Who may open a member's profile page. Resumes are never visible beyond project relations. */
public enum ProfileVisibility {
  /** Only people who share a project or a pending request with the member. */
  TEAMMATES,
  /** Any signed-in member of the platform (the campus). */
  CAMPUS
}
