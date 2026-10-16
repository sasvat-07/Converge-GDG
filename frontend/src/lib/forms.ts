import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { isApiError } from "../api/http";

/**
 * Puts the API's field errors (problem+json "errors") onto the matching form fields.
 * Returns true when at least one field error was applied.
 */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
): boolean {
  if (!isApiError(error)) return false;
  let applied = false;
  for (const [field, message] of Object.entries(error.fieldErrors)) {
    if ((fields as readonly string[]).includes(field)) {
      setError(field as Path<T>, { type: "server", message });
      applied = true;
    }
  }
  if (error.code === "weak_password" && (fields as readonly string[]).includes("password")) {
    setError("password" as Path<T>, { type: "server", message: error.message });
    applied = true;
  }
  return applied;
}
