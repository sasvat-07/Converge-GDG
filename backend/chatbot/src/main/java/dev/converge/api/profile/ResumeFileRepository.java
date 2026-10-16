package dev.converge.api.profile;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface ResumeFileRepository extends JpaRepository<ResumeFile, Long> {

  /** File metadata without the content column. */
  interface ResumeFileInfo {
    Long getProfileId();

    String getFilename();

    int getSizeBytes();

    java.time.Instant getUploadedAt();
  }

  Optional<ResumeFileInfo> findInfoByProfileId(Long profileId);

  @Query("select r.profileId from ResumeFile r order by r.profileId")
  List<Long> findAllProfileIds();
}
