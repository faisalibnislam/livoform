/**
 * Keeps a page working while the browser translates it.
 *
 * Google Translate and Edge's translator swap each piece of text for a <font>
 * element. React still holds the text it drew, and when that text goes away it
 * asks the old parent to remove it, which throws and takes the whole page down
 * with any answers typed so far (React issue 11538). On a translated page
 * these two calls now carry on when the node has moved; on any other page they
 * throw as they always did. Livoform never draws <font> itself, so one being
 * there means a translator is at work.
 */
export function guardTranslatedPages(win: Window & typeof globalThis = window) {
  const proto = win.Node.prototype;
  const translated = () => win.document.querySelector("font") !== null;
  const { removeChild, insertBefore } = proto;

  proto.removeChild = function <T extends Node>(this: Node, child: T): T {
    if (child.parentNode !== this && translated()) {
      // Already swapped out: take it from wherever the translator put it, if anywhere.
      if (child.parentNode) removeChild.call(child.parentNode, child);
      return child;
    }
    return removeChild.call(this, child) as T;
  };

  proto.insertBefore = function <T extends Node>(this: Node, node: T, before: Node | null): T {
    if (before && before.parentNode !== this && translated()) {
      // The neighbour may sit inside the <font> that replaced it: go before that.
      let at: Node | null = before;
      while (at && at.parentNode !== this) at = at.parentNode;
      return insertBefore.call(this, node, at) as T;
    }
    return insertBefore.call(this, node, before) as T;
  };
}
