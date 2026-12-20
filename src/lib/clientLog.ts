/**
 * Structured client-side logging for Cryingdo frontend features.
 *
 * Entries are JSON so they can be collected by a browser log forwarder later.
 * Never pass passwords, tokens, cookies, identifiers typed by the user, or other personal data.
 */

export type ClientLogEvent = {
  /** Dotted operation name, such as "auth.login". */
  operation: string;
  /** Frontend component that performed the operation. */
  component: string;
  /** Resource the operation acted on, such as an API route. Never user data. */
  target: string;
  result: "success" | "failure";
  correlationId?: string;
  durationMs?: number;
  status?: number;
  /** Stable failure reason, such as an API error code or "network_error". */
  failureCategory?: string;
  /** Extra safe context, such as a step name or a list of invalid field names. */
  context?: Record<string, string | number | boolean | string[]>;
};

export function logClientEvent(event: ClientLogEvent) {
  const entry = {
    timestamp: new Date().toISOString(),
    level: event.result === "success" ? "info" : "warn",
    service: "cryingdo-frontend",
    ...event,
  };
  const line = JSON.stringify(entry);
  if (event.result === "success") console.info("[cryingdo]", line);
  else console.warn("[cryingdo]", line);
}

export function newCorrelationId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  // Fallback for non-secure contexts: RFC 4122 version 4 layout from getRandomValues.
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
