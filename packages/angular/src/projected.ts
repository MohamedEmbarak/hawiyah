/** Whether the application put an element or a text into a region of a template. It is asked in ngAfterContentChecked: the
 * projected nodes are then in their place, and the bindings of the component are not yet checked. `own` are the elements that the
 * component itself wrote into the region. */
export function isFilled(region: Node | undefined, ...own: (Node | undefined)[]): boolean {
  return !!region && Array.from(region.childNodes).some(node => !own.includes(node) && (node.nodeType === 1 || (node.nodeType === 3 && !!node.textContent?.trim())));
}
