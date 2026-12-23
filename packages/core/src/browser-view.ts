/** The window of an element or a document, or undefined where nothing can be measured: a server document has no layout, and
 * one that no window shows has none either. What opens, moves or scrolls something asks here first and then does nothing. */
export function getView(node: Element | Document | null | undefined): (WindowProxy & typeof globalThis) | undefined {
  const element = node && 'documentElement' in node ? node.documentElement : node; const view = element?.ownerDocument?.defaultView;
  return typeof element?.getBoundingClientRect === 'function' && typeof view?.getComputedStyle === 'function' ? view : undefined;
}

/** The element that has the focus in the tree of `node`, which can be a shadow tree. */
export const focusedBeside = (node: Element) => (node.getRootNode() as Document | ShadowRoot).activeElement;

/** Whether `moment`, a value of `performance.now()`, is less than `time` milliseconds ago. One that lies ahead is not: the
 * clock has started anew since then, as it does between two tests with false timers. */
export function isRecent(view: Window, moment: number, time: number): boolean {
  const passed = view.performance.now() - moment;
  return passed >= 0 && passed < time;
}
