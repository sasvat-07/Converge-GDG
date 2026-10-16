package dev.converge.api.profile;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;

public final class PdfText {

  private static final byte[] MAGIC = {'%', 'P', 'D', 'F', '-'};

  private PdfText() {}

  /** True when the bytes start with the PDF signature (the declared MIME type is not trusted). */
  public static boolean looksLikePdf(byte[] bytes) {
    if (bytes == null || bytes.length < MAGIC.length) return false;
    for (int i = 0; i < MAGIC.length; i++) {
      if (bytes[i] != MAGIC[i]) return false;
    }
    return true;
  }

  /** Extracted text, or null when the PDF is unreadable or has no text layer (e.g. a scan). */
  public static String extract(byte[] bytes) {
    try (PDDocument doc = Loader.loadPDF(bytes)) {
      String text = new PDFTextStripper().getText(doc);
      return text == null || text.isBlank() ? null : text.trim();
    } catch (Exception e) {
      return null;
    }
  }
}
