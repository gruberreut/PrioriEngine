// Pure request-validation helpers shared by route handlers: no HTTP, no DB.
// Each returns null (or false) for an invalid value, so a route can map any
// failure to one 400. Which fields a request accepts stays in its route.

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The parsed body if it's a JSON object; null for invalid JSON, an array, null or a primitive. */
export function parseJsonObject(raw: string): Record<string, unknown> | null {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

/** True for a UUID string, in any letter case (PostgreSQL's uuid type accepts both). */
export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

/** The trimmed string if the value is a string with content after trimming, else null. */
export function nonEmptyTrimmed(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

/** True for a finite number above zero. A numeric string isn't one. */
export function isPositiveNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}
