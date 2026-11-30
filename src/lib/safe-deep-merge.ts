const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function copySafeJson(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(copySafeJson);
  if (!isPlainRecord(value)) return value;

  const result: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (UNSAFE_KEYS.has(key)) continue;
    result[key] = copySafeJson(entry);
  }
  return result;
}

/**
 * Merge JSON records without allowing prototype-related property names to
 * enter the result. Supabase JSONB values are untrusted input at this boundary.
 */
export function deepMergeJson<T = unknown>(base: unknown, override: unknown): T {
  if (Array.isArray(override)) return copySafeJson(override) as T;
  if (override === undefined) return copySafeJson(base) as T;
  if (!isPlainRecord(override)) return override as T;

  const result = (isPlainRecord(base) ? copySafeJson(base) : {}) as Record<string, unknown>;
  for (const [key, value] of Object.entries(override)) {
    if (UNSAFE_KEYS.has(key)) continue;
    result[key] = isPlainRecord(value)
      ? deepMergeJson(result[key], value)
      : copySafeJson(value);
  }
  return result as T;
}
