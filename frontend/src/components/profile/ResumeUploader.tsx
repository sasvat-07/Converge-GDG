import { FileText, Upload } from "lucide-react";
import { useRef, useState, type DragEvent } from "react";
import { errorMessage } from "../../api/http";
import { useUploadResume } from "../../api/queries";
import type { ProfileView } from "../../api/types";
import { useToast } from "../../context/toast";
import { validateResumeFile } from "../../lib/files";
import { formatBytes, formatDate } from "../../lib/format";

/** Drag-and-drop or click to upload/replace the resume PDF. */
export function ResumeUploader({ profile, onUploaded }: { profile: ProfileView; onUploaded?: () => void }) {
  const upload = useUploadResume();
  const { addToast } = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const choose = (file: File | undefined) => {
    if (!file) return;
    const problem = validateResumeFile(file);
    setError(problem);
    if (problem) return;
    upload.mutate(file, {
      onSuccess: () => {
        addToast("Resume uploaded. We're reading it now.", "success");
        onUploaded?.();
      },
      onError: (e) => setError(errorMessage(e, "Upload failed")),
    });
  };

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setDragOver(false);
    choose(event.dataTransfer.files?.[0]);
  };

  return (
    <div className="resume-uploader">
      {profile.resumeFile && (
        <p className="resume-current">
          <FileText size={16} aria-hidden="true" />
          <span>
            Current: <strong>{profile.resumeFile.filename ?? "resume.pdf"}</strong> ·{" "}
            {formatBytes(profile.resumeFile.sizeBytes)} · uploaded {formatDate(profile.resumeFile.uploadedAt)}
          </span>
        </p>
      )}
      <button
        type="button"
        className={`file-drop-zone file-drop-zone--compact${dragOver ? " drag-active" : ""}`}
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        disabled={upload.isPending}
        aria-describedby={error ? "resume-upload-error" : "resume-upload-hint"}
      >
        {upload.isPending ? <span className="spinner" aria-hidden="true" /> : <Upload aria-hidden="true" />}
        <span className="file-drop-title">
          {upload.isPending ? "Uploading…" : profile.resumeFile ? "Replace your resume" : "Upload your resume"}
        </span>
        <span id="resume-upload-hint" className="hint">
          Click or drag a PDF here · up to 5 MB
        </span>
      </button>
      <input
        ref={input}
        type="file"
        accept="application/pdf,.pdf"
        hidden
        onChange={(e) => {
          choose(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {error && (
        <p id="resume-upload-error" className="form-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
