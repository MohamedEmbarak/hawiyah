/** The markup of an Alert in every adapter, by case. The test of React, of Vue and of Angular renders the same names, and
 * the one of vanilla connects the markup as it stands here. */
const icon = (name: string) => `<span class="hw-icon hw-alert-icon" data-icon="${name}" aria-hidden="true"></span>`;
const close = '<button type="button" class="hw-button hw-alert-dismiss" data-variant="ghost" data-size="md" aria-label="Close"><span class="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true"></span></button>';
const retry = '<button type="button" class="hw-button" data-variant="secondary" data-size="sm">Try again</button>', details = '<a class="hw-link" href="/status">Details</a>';
export const alertMarkup = {
  plain: `<div class="hw-alert" id="m" data-tone="info" role="status">${icon('information-circle')}<div class="hw-alert-content"><div class="hw-alert-text"><p>Saved</p></div></div></div>`,
  titled: `<div class="hw-alert" id="m" data-tone="danger" role="alert">${icon('cancel-circle')}<div class="hw-alert-content"><div class="hw-alert-text"><p class="hw-alert-title" id="m-title">Not sent</p><p>Try again later.</p></div></div></div>`,
  heading: `<div class="hw-alert" id="m" data-tone="success" role="status">${icon('checkmark-circle-02')}<div class="hw-alert-content"><div class="hw-alert-text"><h3 class="hw-alert-title" id="m-title">Request <bdi>HW-1024</bdi> was returned</h3><p>Add the missing page.</p></div></div></div>`,
  word: `<div class="hw-alert" id="m" data-tone="warning" role="status">${icon('alert-02')}<div class="hw-alert-content"><div class="hw-alert-text"><span class="hw-sr-only">Warning: </span><p class="hw-alert-title" id="m-title">The service stops at 22:00</p></div></div></div>`,
  'other icon': `<div class="hw-alert" id="m" data-tone="neutral" data-variant="outline" role="status">${icon('calendar-03')}<div class="hw-alert-content"><div class="hw-alert-text"><p>Closed on Friday</p></div></div></div>`,
  'no icon': '<div class="hw-alert" id="m" data-tone="neutral" role="status"><div class="hw-alert-content"><div class="hw-alert-text"><p>Closed on Friday</p></div></div></div>',
  actions: `<div class="hw-alert" id="m" data-tone="danger" data-size="sm" role="alert">${icon('cancel-circle')}<div class="hw-alert-content"><div class="hw-alert-text"><p>The list could not be loaded.</p></div><div class="hw-alert-actions">${retry}${details}</div></div>${close}</div>`,
  page: `<div class="hw-alert" id="m" data-tone="warning" data-placement="page" role="region" aria-labelledby="m-title">${icon('alert-02')}<div class="hw-alert-content"><div class="hw-alert-text"><h2 class="hw-alert-title" id="m-title">The service stops at 22:00</h2><p>It opens again on Sunday.</p></div><div class="hw-alert-actions">${details}</div></div>${close}</div>`,
  'page without a title': `<div class="hw-alert" id="m" data-tone="neutral" data-placement="page" data-size="sm"><div class="hw-alert-content"><div class="hw-alert-text"><p>This service is new.</p></div></div></div>`,
  'page with a name': `<div class="hw-alert" id="m" data-tone="info" data-placement="page" role="region" aria-label="Notice">${icon('information-circle')}<div class="hw-alert-content"><div class="hw-alert-text"><h1 class="hw-alert-title" id="m-title">New opening hours</h1></div></div></div>`,
} as const;
export type AlertCase = keyof typeof alertMarkup;

/** What counts in the comparison: the attributes in the order of their names, without those of a template language. Angular
 * draws an icon and the alert as hosts, and leaves a region that holds nothing in the page, which the stylesheet hides. */
export function alertShape(source: Element | string): string {
  if (typeof source === 'string') { const holder = document.createElement('template'); holder.innerHTML = source; return shape(holder.content.firstElementChild!); }
  return shape(source);
}
function shape(node: Node): string {
  if (node.nodeType === 3) return node.textContent ?? '';
  if (node.nodeType !== 1) return '';
  const element = node as Element, inside = [...element.childNodes].map(shape).join('');
  if (!inside && element.matches('.hw-alert-title, .hw-alert-actions')) return '';
  const name = ({ 'hw-alert': 'div', 'hw-icon': 'span' } as Record<string, string>)[element.localName] ?? element.localName;
  const attributes = [...element.attributes].filter(({ name }) => !/^(?:ng-|_ng|ngh$|hw|data-hw)/.test(name)).map(({ name, value }) => ` ${name}="${value}"`).sort().join('');
  return `<${name}${attributes}>${inside}</${name}>`;
}
