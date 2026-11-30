/**
 * Clipboard action for the developer portfolio.
 * UI callbacks are injected so this utility does not depend on page state.
 */
export async function copyPortfolioText(text, button, showToast, showSound) {
  if (!text) return false;
  let copied = false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      copied = true;
    }
  } catch {
    // Use the compatibility fallback below.
  }

  if (!copied) {
    let field;
    try {
      field = document.createElement("textarea");
      field.value = text;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.append(field);
      field.select();
      copied = document.execCommand("copy");
    } catch {
      copied = false;
    } finally {
      field?.remove();
    }
  }

  if (!copied) {
    showToast?.("GAGAL MENYALIN");
    return false;
  }

  showToast?.("TERSALIN");
  if (button) {
    const originalLabel = button.getAttribute("aria-label") || "Salin informasi";
    button.classList.add("copied");
    button.setAttribute("aria-label", "Berhasil disalin");
    window.setTimeout(() => {
      if (button.isConnected) {
        button.classList.remove("copied");
        button.setAttribute("aria-label", originalLabel);
      }
    }, 1500);
  }
  showSound?.();
  return true;
}
