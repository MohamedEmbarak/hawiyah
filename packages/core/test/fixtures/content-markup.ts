// The markup that the adapters render for the content components, and that an HTML author writes, with the values of the
// tests that compare them. Attributes are compared by name in order. What a framework adds for itself is left out: its own
// attributes, and the comments and empty text nodes it keeps as anchors. A small component whose root is the element of
// Angular itself, such as hw-icon, counts as the span it is in the other adapters, without the inputs written on it.
import { vi } from 'vitest';

const own = /^(?:data-v-.*|data-hw|ng.*|_ng.*)$/u, written = /^(?:class|role|aria-.*|data-(?!hw$).*)$/u;
export function contentMarkup(node: Node): string {
  if (node.nodeType === 3) return node.textContent!;
  if (node.nodeType !== 1) return '';
  const element = node as Element, host = element.localName.startsWith('hw-'), name = host ? 'span' : element.localName;
  const attributes = [...element.attributes].filter(attribute => host ? written.test(attribute.name) : !own.test(attribute.name)).map(({ name, value }) => ` ${name}="${value}"`).sort().join('');
  return `<${name}${attributes}>${[...element.childNodes].map(contentMarkup).join('')}</${name}>`;
}

/** The history of a request: a complete entry with every part, the current one and one that is still to come. */
export const requestHistory = {
  label: 'Request history', completeLabel: 'Complete', upcomingLabel: 'Not started',
  items: [
    { id: 'received', title: 'Received', description: 'We have your request.', dateTime: '2026-10-27', dateLabel: '27 October 2026', status: 'complete' },
    { id: 'review', title: 'In review', status: 'current' },
    { id: 'decision', title: 'Decision', status: 'upcoming' },
  ],
} as const;
export const requestHistoryMarkup = '<ol aria-label="Request history" class="hw-timeline" role="list">'
  + '<li class="hw-timeline-item" data-state="complete"><h3>Received<span class="hw-sr-only" data-hw-timeline-status=""> Complete</span></h3><time datetime="2026-10-27">27 October 2026</time><p>We have your request.</p></li>'
  + '<li aria-current="step" class="hw-timeline-item" data-state="current"><h3>In review</h3></li>'
  + '<li class="hw-timeline-item" data-state="upcoming"><h3>Decision<span class="hw-sr-only" data-hw-timeline-status=""> Not started</span></h3></li></ol>';

/** A listing of three lines with a title. The code ends with a line break, as a file does. */
export const requestBody = {
  id: 'body', label: 'Request body', title: 'request.json', code: '{\n  "service": "permit"\n}\n',
  copyLabel: 'Copy the request body', copiedMessage: 'Copied', failedMessage: 'Not copied',
} as const;
const copyRequest = '<div class="hw-code-block-actions"><span class="hw-copy" data-state="idle"><button aria-label="Copy the request body" class="hw-button hw-icon-button" data-size="sm" data-variant="ghost" type="button"><span aria-hidden="true" class="hw-icon" data-icon="copy-01"></span></button><span aria-atomic="true" aria-live="polite" class="hw-copy-message" role="status"></span></span></div>';
/** The listing as a server prints it and before it is measured: a stop for Tab with a role and a name. */
const listing = (content: string, attributes = ' aria-label="Request body" class="hw-code-block-content" dir="ltr" id="body-code" role="group" tabindex="0" translate="no"') => `<pre${attributes}><code>${content}</code></pre>`;
export const requestBodyMarkup = {
  titled: `<div class="hw-code-snippet hw-code-block" id="body"><div class="hw-code-block-header"><span class="hw-code-block-title"><bdi>request.json</bdi></span>${copyRequest}</div>${listing(requestBody.code)}</div>`,
  untitled: `<div class="hw-code-snippet hw-code-block" id="body">${listing(requestBody.code)}${copyRequest}</div>`,
  numbered: `<div class="hw-code-snippet hw-code-block" id="body">${listing('<span class="hw-code-line">{\n</span><span class="hw-code-line">  "service": "permit"\n</span><span class="hw-code-line">}\n</span>')}${copyRequest}</div>`,
  wrapped: `<div class="hw-code-snippet hw-code-block" data-wrap="true" id="body">${listing(requestBody.code, ' class="hw-code-block-content" dir="ltr" id="body-code" translate="no"')}${copyRequest}</div>`,
  singleLine: `<div class="hw-code-snippet hw-code-block" data-variant="single-line" id="body">${listing('npm run build')}${copyRequest}</div>`,
} as const;
/** The button below a folded listing. */
export const moreMarkup = (label: string, expanded: boolean) => `<div class="hw-code-block-more"><button aria-controls="body-code" aria-expanded="${expanded}" class="hw-button" data-size="sm" data-variant="ghost" type="button">${label}</button></div>`;
/** Gives every listing a size, which jsdom does not have: the width of its code and of the part that shows. */
export function giveListing(code: number, area = 300): { code: number; area: number } {
  const size = { code, area };
  for (const [name, read] of [['clientWidth', () => size.area], ['scrollWidth', () => Math.max(size.code, size.area)], ['clientHeight', () => 100], ['scrollHeight', () => 100]] as const) vi.spyOn(HTMLPreElement.prototype, name, 'get').mockImplementation(read);
  return size;
}
