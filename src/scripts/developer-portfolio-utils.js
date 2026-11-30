/**
 * URL policy shared by the developer portfolio's data-link controls.
 * @param {unknown} value
 * @param {string} baseUrl
 * @returns {string | null}
 */
export function safePortfolioUrl(value, baseUrl) {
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
