/** What stands in the box of a field, from its start to its end, in one word or two for each part. The element of an icon is
 * a span, in Angular that of its component. */
export const boxParts = (box: Element): string[] => [...box.children].map(part => {
  if (part.matches('.hw-icon.hw-input-icon[data-size="md"][aria-hidden="true"]')) return [part.getAttribute('data-position'), part.getAttribute('data-icon'), part.hasAttribute('data-directional') ? 'turns' : ''].filter(Boolean).join(' ');
  return part.localName;
});
