package dev.converge.api.profile;

/** Lifecycle of the AI resume parse, shown to the user so they never wait on a silent failure. */
public enum ParseStatus {
  /** No resume uploaded yet. */
  NONE,
  PENDING,
  PARSED,
  FAILED
}
