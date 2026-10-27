package dev.converge.api.profile;

import dev.converge.api.ml.MlSyncKind;
import dev.converge.api.ml.MlSyncService;
import java.time.Instant;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Background resume parsing: PDF → text → Gemini → {@link ResumeData}. Every outcome ends in a
 * user-visible {@link ParseStatus} with a readable reason, never a silent empty profile.
 */
@Service
public class ResumeParsingService {

  private static final Logger log = LoggerFactory.getLogger(ResumeParsingService.class);

  private final ProfileRepository profiles;
  private final ResumeFileRepository files;
  private final GeminiClient gemini;
  private final ResumeJson resumeJson;
  private final MlSyncService mlSync;
  private final TransactionTemplate tx;

  public ResumeParsingService(
      ProfileRepository profiles,
      ResumeFileRepository files,
      GeminiClient gemini,
      ResumeJson resumeJson,
      MlSyncService mlSync,
      TransactionTemplate tx) {
    this.profiles = profiles;
    this.files = files;
    this.gemini = gemini;
    this.resumeJson = resumeJson;
    this.mlSync = mlSync;
    this.tx = tx;
  }

  @Async("parseExecutor")
  @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
  public void onResumeUploaded(ResumeUploadedEvent event) {
    parse(event.profileId());
  }

  public void parse(long profileId) {
    ResumeFile file = files.findById(profileId).orElse(null);
    if (file == null) {
      fail(profileId, "No resume file was found. Upload your resume again.");
      return;
    }
    String text = PdfText.extract(file.getContent());
    if (text == null) {
      fail(
          profileId,
          "We couldn't read any text from this PDF. If it is a scan or an image, export it as a"
              + " text-based PDF and upload it again.");
      return;
    }
    if (!gemini.isEnabled()) {
      fail(profileId, "Automatic resume parsing is not configured on this server.");
      return;
    }
    try {
      ResumeData data = gemini.parseResume(text);
      tx.executeWithoutResult(
          status ->
              profiles
                  .findById(profileId)
                  .ifPresent(
                      p -> {
                        p.setParsedResume(resumeJson.write(data));
                        p.setParseStatus(ParseStatus.PARSED);
                        p.setParseError(null);
                        p.setParsedAt(Instant.now());
                        fillBlanks(p, data);
                        mlSync.enqueue(MlSyncKind.RESUME_UPSERT, profileId);
                      }));
      log.info("Parsed resume for profile {}", profileId);
    } catch (GeminiClient.GeminiException e) {
      log.warn("Resume parsing failed for profile {}: {}", profileId, e.getMessage());
      fail(profileId, "The AI service couldn't parse your resume right now. Try again in a few minutes.");
    }
  }

  private void fail(long profileId, String reason) {
    tx.executeWithoutResult(
        status ->
            profiles
                .findById(profileId)
                .ifPresent(
                    p -> {
                      p.setParseStatus(ParseStatus.FAILED);
                      p.setParseError(reason);
                    }));
  }

  /** Fill profile fields the member left empty with what the parser found. */
  private static void fillBlanks(Profile p, ResumeData data) {
    if (data.profile() == null) return;
    if (p.getName() == null) p.setName(data.profile().name());
    if (p.getYear() == null) p.setYear(data.profile().year());
    if (p.getDepartment() == null) p.setDepartment(data.profile().department());
    if (p.getInstitution() == null) p.setInstitution(data.profile().institution());
  }
}
