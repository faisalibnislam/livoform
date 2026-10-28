/**
 * Pointing at a button Livoform AI named: the element marked
 * data-ask-spot="<id>" is scrolled into view and ringed for a few seconds.
 *
 * It only points. Nothing here clicks, focuses or submits: the person presses
 * the button, and anything that changes or deletes asks them to confirm in
 * the page's own dialog.
 */

/** How long to wait for the page (and a switched company) to render the spot. */
const WAIT_MS = 6000;
/** How long the ring stays. */
const LIT_MS = 4500;

export function spotSelector(id: string) {
  return `[data-ask-spot="${id.replace(/[^a-z0-9.-]/gi, "")}"]`;
}

function visible(el: Element) {
  const box = el.getBoundingClientRect();
  return box.width > 0 && box.height > 0;
}

/** Resolves true once the spot is found and lit, false if it never appeared. */
export function spotlight(id: string, doc: Document = document): Promise<boolean> {
  const selector = spotSelector(id);
  return new Promise((resolve) => {
    const started = Date.now();
    const look = () => {
      const el = [...doc.querySelectorAll<HTMLElement>(selector)].find(visible);
      if (el) {
        el.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
        el.setAttribute("data-ask-lit", "true");
        window.setTimeout(() => el.removeAttribute("data-ask-lit"), LIT_MS);
        resolve(true);
        return;
      }
      if (Date.now() - started > WAIT_MS) resolve(false);
      else window.setTimeout(look, 150);
    };
    look();
  });
}
