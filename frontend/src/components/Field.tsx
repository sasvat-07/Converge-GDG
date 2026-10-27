import type { ReactNode } from "react";

interface FieldProps {
  id: string;
  label: ReactNode;
  required?: boolean;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
}

/**
 * Label + control + hint + inline error. Give the control id={id} and
 * aria-describedby={describedBy(id, hint, error)} (see lib/a11y.ts) so screen readers read the hint and the error.
 */
export function Field({ id, label, required, hint, error, children }: FieldProps) {
  return (
    <div className="form-group">
      <label className="form-label" htmlFor={id}>
        {label}
        {required && (
          <span className="form-required" aria-hidden="true">
            {" "}
            *
          </span>
        )}
      </label>
      {children}
      {hint && !error && (
        <span id={`${id}-hint`} className="form-hint">
          {hint}
        </span>
      )}
      {error && (
        <span id={`${id}-error`} className="form-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
