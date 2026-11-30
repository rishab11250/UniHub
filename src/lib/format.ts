/**
 * Formats a Date object or ISO string in Asia/Kolkata (IST) timezone.
 */
export function formatIST(
  dateInput: Date | string,
  options?: Intl.DateTimeFormatOptions
): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (isNaN(date.getTime())) return "";

  const defaultOptions: Intl.DateTimeFormatOptions = {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  };

  return new Intl.DateTimeFormat("en-IN", options || defaultOptions).format(date);
}

/**
 * Formats a Date as YYYY-MM-DD in Asia/Kolkata timezone.
 */
export function formatDateKeyIST(dateInput: Date | string): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/**
 * Formats an API error response, including Zod `details` fieldErrors when present.
 */
export function formatApiError(
  json: { error?: string; details?: Record<string, string[] | undefined> } | null | undefined,
  fallback: string
): string {
  const base = json?.error || fallback;
  if (!json?.details || typeof json.details !== "object") {
    return base;
  }

  const fieldMessages = Object.entries(json.details).flatMap(([field, msgs]) =>
    Array.isArray(msgs)
      ? msgs.filter(Boolean).map((msg) => `${field}: ${msg}`)
      : []
  );

  if (fieldMessages.length === 0) {
    return base;
  }

  return `${base} — ${fieldMessages.join("; ")}`;
}
