package dev.converge.api.request;

public enum RequestType {
  /** Owner invites a member to join; the invitee accepts or declines. */
  INVITE,
  /** A member asks to join; the owner accepts or declines. */
  JOIN_REQUEST,
  /** Prompt for a member to rate a teammate after a project is completed. */
  RATING
}
