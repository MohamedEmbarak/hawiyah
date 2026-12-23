// The markup that the four adapters have in common, for tests that compare an adapter with the documented HTML.
const references = new Set(['id', 'for', 'aria-labelledby', 'aria-describedby', 'aria-controls', 'aria-details']);
/** What the contract leaves open is left out: comments, the order of attributes and classes, white space beside the text,
 * generated ids (counted in the order in which they appear), the marks and the inputs that Angular leaves on an element, and
 * the name of the element that carries a component of Angular. */
export function comparable(source: Element | string): string {
  const holder = document.createElement('template'); holder.innerHTML = typeof source === 'string' ? source : source.outerHTML;
  const ids = new Map<string, string>();
  const id = (name: string) => { if (!ids.has(name)) ids.set(name, `#${ids.size + 1}`); return ids.get(name)!; };
  const write = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent!.replace(/\s+/gu, ' ');
    if (node.nodeType !== Node.ELEMENT_NODE) return '';
    const element = node as Element, host = element.localName.startsWith('hw-');
    const attributes = [...element.attributes].filter(({ name }) => !/^(?:ng-|_ng|ngh$|hw)/u.test(name) && (!host || /^(?:class|id|role|style|hidden|aria-.+|data-.+)$/u.test(name))).map(({ name, value }) =>
      ` ${name}="${references.has(name) ? value.split(/\s+/u).filter(Boolean).map(id).join(' ') : name === 'class' ? [...element.classList].sort().join(' ') : name === 'style' ? value.replace(/\s*([:;])\s*/gu, '$1').replace(/;$/u, '') : value}"`).sort().join('');
    const name = host ? 'span' : element.localName;
    return `<${name}${attributes}>${[...element.childNodes].map(write).join('')}</${name}>`;
  };
  return [...holder.content.childNodes].map(write).join('');
}
/** The documented HTML of a test: line breaks between its elements are for the reader. */
export const authored = (html: string): string => comparable(html.trim().replace(/>\s*\n\s*</gu, '><'));
