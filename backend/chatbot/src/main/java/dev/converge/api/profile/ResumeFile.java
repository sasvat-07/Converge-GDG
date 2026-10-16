package dev.converge.api.profile;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * The original resume PDF, kept in its own table so profile and list queries never load the
 * binary content.
 */
@Entity
@Table(name = "resume_files")
@Getter
@Setter
@NoArgsConstructor
public class ResumeFile {

  @Id
  @Column(name = "profile_id")
  private Long profileId;

  @Column(nullable = false)
  private byte[] content;

  private String filename;

  @Column(name = "size_bytes", nullable = false)
  private int sizeBytes;

  @Column(name = "content_type", nullable = false, length = 100)
  private String contentType = "application/pdf";

  @Column(name = "uploaded_at", nullable = false)
  private Instant uploadedAt = Instant.now();
}
