/** Focus as the reader moves it, with Tab or a click: the browser then does not call the `focus()` of the element. A
 * script that does call it opens no list (packages/core/src/control-focus.ts). */
export const reach = (element: HTMLElement): void => HTMLElement.prototype.focus.call(element);
