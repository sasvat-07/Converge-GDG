package dev.converge.api.profile;

/** Published inside the upload transaction; parsing starts only after it commits. */
public record ResumeUploadedEvent(long profileId) {}
