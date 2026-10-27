import { MAX_RESUME_BYTES } from "./config";

/** Client-side check before uploading; the server re-checks (magic bytes, size). */
export function validateResumeFile(file: File): string | null {
  // Some browsers report an empty MIME type for valid PDFs, so accept the extension too.
  const looksPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
  if (!looksPdf) return "Please choose a PDF file.";
  if (file.size > MAX_RESUME_BYTES) return `That file is too large. Resumes must be ${MAX_RESUME_BYTES / (1024 * 1024)} MB or smaller.`;
  if (file.size === 0) return "That file is empty.";
  return null;
}
