"use client";

/**
 * Puts text on the clipboard. The async clipboard needs a secure page and
 * focus; where it is refused, a hidden selection and the old copy command
 * still work in most browsers. Resolves to whether it took.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.cssText = "position:fixed;top:0;left:0;opacity:0;pointer-events:none";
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

type Toast = (message: string, options?: { detail?: string; tone?: "default" | "error" }) => void;

/** Copies and says so, or says what to do instead - the toast every copy action shows. */
export async function copyWithToast(text: string, done: string, toast: Toast) {
  if (await copyText(text)) toast(done);
  else toast("Livoform could not reach the clipboard", { detail: "Select the text and copy it by hand.", tone: "error" });
}
