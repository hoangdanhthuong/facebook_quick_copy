export async function copyText(text, signal) {
  if (signal.aborted) return false;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    if (signal.aborted) return false;
  }

  const field = document.createElement("textarea");
  field.value = text;
  field.readOnly = true;
  field.style.cssText =
    "position:fixed;inset:0 auto auto 0;opacity:0;pointer-events:none";
  const previousFocus = document.activeElement;
  document.body.append(field);
  try {
    field.focus({ preventScroll: true });
    field.select();
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    field.remove();
    previousFocus?.focus({ preventScroll: true });
  }
}
