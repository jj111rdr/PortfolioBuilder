// Copies text to the clipboard. Returns true if it worked.
//
// navigator.clipboard is the modern API, but browsers only allow it on
// https:// pages (and localhost). The fallback — select a hidden textarea and
// run the old "copy" command — covers anything else.
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}
