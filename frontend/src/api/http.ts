import { API_BASE_URL } from "../lib/config";

/** A failed API call, normalised from the API's RFC 9457 problem+json body. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fieldErrors: Record<string, string>;

  constructor(status: number, code: string, message: string, fieldErrors: Record<string, string> = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

/** Human-readable message for any thrown value. */
export function errorMessage(error: unknown, fallback = "Something went wrong"): string {
  if (isApiError(error)) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

interface HttpHooks {
  getToken: () => string | null;
  /** Called once when an authenticated request comes back 401 (expired or revoked session). */
  onUnauthorized: () => void;
}

let hooks: HttpHooks = { getToken: () => null, onUnauthorized: () => {} };

export function configureHttp(next: HttpHooks) {
  hooks = next;
}

function requestId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  json?: unknown;
  body?: BodyInit;
}

async function send(path: string, options: RequestOptions = {}): Promise<Response> {
  const { json, headers, ...rest } = options;
  const token = hooks.getToken();
  const finalHeaders = new Headers(headers);
  finalHeaders.set("X-Request-ID", requestId());
  if (!finalHeaders.has("Accept")) finalHeaders.set("Accept", "application/json, application/problem+json");
  if (token) finalHeaders.set("Authorization", `Bearer ${token}`);
  let body = rest.body;
  if (json !== undefined) {
    finalHeaders.set("Content-Type", "application/json");
    body = JSON.stringify(json);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...rest, headers: finalHeaders, body });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError(0, "network_error", "Can't reach Converge. Check your connection and try again.");
  }

  if (!response.ok) {
    const problem = await readProblem(response);
    if (response.status === 401 && token) hooks.onUnauthorized();
    throw problem;
  }
  return response;
}

async function readProblem(response: Response): Promise<ApiError> {
  try {
    const data = (await response.json()) as {
      detail?: string;
      title?: string;
      code?: string;
      errors?: Record<string, string>;
    };
    return new ApiError(
      response.status,
      data.code ?? "error",
      data.detail ?? data.title ?? `Request failed (${response.status})`,
      data.errors ?? {},
    );
  } catch {
    return new ApiError(response.status, "error", `Request failed (${response.status})`);
  }
}

export async function apiFetch<T>(path: string, options?: RequestOptions): Promise<T> {
  const response = await send(path, options);
  if (response.status === 204 || response.headers.get("Content-Length") === "0") {
    return undefined as T;
  }
  return (await response.json()) as T;
}

/** Downloads a file (PDF, ZIP) with the auth header and saves it with the server's file name. */
export async function apiDownload(path: string, fallbackName: string): Promise<void> {
  const response = await send(path, { headers: { Accept: "*/*" } });
  const blob = await response.blob();
  const disposition = response.headers.get("Content-Disposition") ?? "";
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition);
  const filename = match ? decodeURIComponent(match[1]) : fallbackName;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
