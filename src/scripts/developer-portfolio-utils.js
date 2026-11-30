/**
 * URL policy shared by the developer portfolio's data-link controls.
 * Callers provide the page URL so relative links retain the existing behavior.
 */
export function safePortfolioUrl(value: unknown, baseUrl: string): string | null {
  if (typeof value !== "string" || value.length > 2048) return null;
  try {
    const url = new URL(value, baseUrl);
    return ["https:", "http:", "mailto:", "tel:"].includes(url.protocol) &&
      !url.username && !url.password
      ? url.href
      : null;
  } catch {
    return null;
  }
}
