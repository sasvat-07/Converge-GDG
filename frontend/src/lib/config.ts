const raw = (import.meta.env.VITE_API_BASE_URL ?? "").trim();

/** Prefix for API calls: "" means same origin (Vite proxy in development). */
export const API_BASE_URL = raw === "same-origin" ? "" : raw.replace(/\/+$/, "");

export const APP_VERSION: string = import.meta.env.VITE_APP_VERSION ?? "dev";

export const MAX_RESUME_BYTES = 5 * 1024 * 1024;

export const REPO_URL = "https://github.com/sasvat007/Converge-GDG";
