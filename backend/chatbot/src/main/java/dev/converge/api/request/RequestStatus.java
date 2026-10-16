package dev.converge.api.request;

public enum RequestStatus {
  PENDING,
  ACCEPTED,
  DECLINED,
  CANCELLED,
  /** A rating prompt whose rating has been submitted. */
  DONE
}
