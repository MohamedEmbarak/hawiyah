export type Direction = 'ltr' | 'rtl';
export type Orientation = 'horizontal' | 'vertical';

export function getDirection(element: Element): Direction {
  const computed = element.ownerDocument.defaultView?.getComputedStyle(element).direction;
  if (computed === 'rtl' || computed === 'ltr') return computed;
  return element.closest('[dir]')?.getAttribute('dir') === 'rtl' ? 'rtl' : 'ltr';
}
