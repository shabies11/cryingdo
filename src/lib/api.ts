import { logClientEvent, newCorrelationId } from "./clientLog";

export const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export type FieldErrors = Record<string, string[]>;

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
    readonly fields: FieldErrors = {},
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type ApiRequestOptions = RequestInit & {
  /** Operation name used in logs, such as "auth.login". */
  operation: string;
  /** Component name used in logs. */
  component: string;
};

/**
 * Calls the Cryingdo API with credentials, a correlation ID shared with the backend logs,
 * and one structured success or failure log entry per request.
 */
export async function apiRequest<T = Record<string, unknown>>(path: string, options: ApiRequestOptions): Promise<T> {
  const { operation, component, ...init } = options;
  const correlationId = newCorrelationId();
  const startedAt = performance.now();
  const elapsed = () => Math.round(performance.now() - startedAt);

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      credentials: "include",
      headers: {
        ...(init.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
        "X-Correlation-ID": correlationId,
        ...(init.headers ?? {}),
      },
    });
  } catch {
    logClientEvent({ operation, component, target: path, result: "failure", correlationId, durationMs: elapsed(), failureCategory: "network_error" });
    throw new ApiError("We could not reach Cryingdo. Check your connection and try again.", 0, "network_error");
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const code: string = payload.error?.code ?? `http_${response.status}`;
    const fields: FieldErrors = payload.error?.fields ?? {};
    logClientEvent({
      operation,
      component,
      target: path,
      result: "failure",
      correlationId,
      durationMs: elapsed(),
      status: response.status,
      failureCategory: code,
      ...(Object.keys(fields).length ? { context: { invalidFields: Object.keys(fields) } } : {}),
    });
    throw new ApiError(payload.error?.message ?? "Something went wrong. Please try again.", response.status, code, fields);
  }

  logClientEvent({ operation, component, target: path, result: "success", correlationId, durationMs: elapsed(), status: response.status });
  return payload as T;
}
