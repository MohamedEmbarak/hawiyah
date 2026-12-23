// The markup that the adapters render for the content components, and that an HTML author writes, with the values of the
// tests that compare them. Attributes are compared by name in order. What a framework adds for itself is left out: its own
// attributes, and the comments and empty text nodes it keeps as anchors. A small component whose root is the element of
// Angular itself, such as hw-icon, counts as the span it is in the other adapters, without the inputs written on it. An
// attribute that chooses the place of projected content, such as hwStatChart, is left out too.
import { vi } from 'vitest';

const own = /^(?:data-v-.*|data-hw|ng.*|_ng.*|hw[a-z]+)$/u, written = /^(?:class|role|aria-.*|data-(?!hw$).*)$/u;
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

/** The same history with who did what: an entry with an icon, a tone and its word, one whose own word is hidden, and one that
 * has its marker because of the icons of the others. */
export const requestHandling = {
  label: 'Handling of the request', completeLabel: 'Complete', upcomingLabel: 'Not started', size: 'sm',
  items: [
    { id: 'returned', title: 'Returned', icon: 'cancel-circle', tone: 'danger', statusLabel: 'Papers missing', byline: 'Licensing office', dateTime: '2026-10-29', dateLabel: '29 October 2026', description: 'Add the lease.', status: 'complete' },
    { id: 'review', title: 'In review', byline: 'Sara Alharbi', statusLabel: 'Since yesterday', status: 'current' },
    { id: 'decision', title: 'Decision', tone: 'neutral', dateLabel: 'Within five days', status: 'upcoming' },
  ],
} as const;
export const requestHandlingMarkup = '<ol aria-label="Handling of the request" class="hw-timeline" data-markers="icon" data-size="sm" role="list">'
  + '<li class="hw-timeline-item" data-state="complete"><span aria-hidden="true" class="hw-timeline-marker" data-tone="danger"><span aria-hidden="true" class="hw-icon" data-icon="cancel-circle"></span></span><h3>Returned <span class="hw-badge" data-tone="danger">Papers missing</span></h3><span class="hw-timeline-byline">Licensing office</span> <time datetime="2026-10-29">29 October 2026</time><p>Add the lease.</p></li>'
  + '<li aria-current="step" class="hw-timeline-item" data-state="current"><span aria-hidden="true" class="hw-timeline-marker"></span><h3>In review<span class="hw-sr-only" data-hw-timeline-status=""> Since yesterday</span></h3><span class="hw-timeline-byline">Sara Alharbi</span></li>'
  + '<li class="hw-timeline-item" data-state="upcoming"><span aria-hidden="true" class="hw-timeline-marker" data-tone="neutral"></span><h3>Decision<span class="hw-sr-only" data-hw-timeline-status=""> Not started</span></h3><time>Within five days</time></li></ol>';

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

/** Results of a search: one with every part of a page, a document with an icon, and one with a title alone. */
export const searchResults = {
  label: 'Search results', query: 'LICENCE renew',
  items: [
    { id: 'renew', title: 'Renew a driving licence', href: '/renew', description: 'Renew it before it expires.', category: 'Service', metadata: [{ value: '27 October 2026', dateTime: '2026-10-27' }, { label: 'Duration', value: '2 days' }], image: { src: '/licence.png', alt: '' }, icon: 'file-01' },
    { id: 'form', title: 'Application form', description: 'For a new licence', metadata: [{ value: 'PDF' }], icon: 'file-01' },
    { id: 'fees', title: 'Fees', href: '/fees' },
  ],
} as const;
const match = (text: string) => `<mark class="hw-result-match">${text}</mark>`;
const result = (level: number, title: string, rest = '', before = '', after = '') => `<li class="hw-result">${before}<div class="hw-result-body"><h${level} class="hw-result-title">${title}</h${level}>${rest}</div>${after}</li>`;
const fileIcon = '<span aria-hidden="true" class="hw-result-icon"><span aria-hidden="true" class="hw-icon" data-icon="file-01"></span></span>';
/** The entries of `searchResults` at a heading level; `mark` marks the places of the words. */
const results = (level: number, mark: (text: string) => string = text => text) => ({
  renew: result(level, `<a class="hw-link" href="/renew">${mark('Renew')} a driving ${mark('licence')}</a>`, `<p class="hw-result-description">${mark('Renew')} it before it expires.</p><ul class="hw-result-metadata" role="list"><li><span class="hw-badge" data-tone="neutral">Service</span></li><li><bdi><time datetime="2026-10-27">27 October 2026</time></bdi></li><li><span class="hw-result-label">Duration</span> <bdi>2 days</bdi></li></ul>`, '', '<img alt="" class="hw-result-image" loading="lazy" src="/licence.png"></img>'),
  form: result(level, 'Application form', `<p class="hw-result-description">For a new ${mark('licence')}</p><ul class="hw-result-metadata" role="list"><li><bdi>PDF</bdi></li></ul>`, fileIcon),
  fees: result(level, '<a class="hw-link" href="/fees">Fees</a>'),
});
const [plain, marked] = [results(3), results(4, match)];
export const searchResultsMarkup = {
  list: `<ul aria-label="Search results" class="hw-result-list" role="list">${plain.renew}${plain.form}${plain.fees}</ul>`,
  /** By section, with the words of the search marked. The section without entries is left out. */
  sections: `<div aria-label="Search results" class="hw-result-sections" id="found" role="group"><section aria-labelledby="found-section-1" class="hw-result-section"><h3 class="hw-result-section-title" id="found-section-1">Services</h3><ul class="hw-result-list" role="list">${marked.renew}${marked.fees}</ul></section><section aria-labelledby="found-section-3" class="hw-result-section"><h3 class="hw-result-section-title" id="found-section-3">Documents</h3><ul class="hw-result-list" role="list">${marked.form}</ul></section></div>`,
} as const;
export const searchSections = [
  { id: 'services', title: 'Services', items: [searchResults.items[0], searchResults.items[2]] }, { id: 'news', title: 'News', items: [] }, { id: 'documents', title: 'Documents', items: [searchResults.items[1]] },
] as const;

/** The marks of an Indicator: on the corner of an element, or alone in a line. */
const indicatorMark = (text: string, hidden = true, tone = 'danger') => `<span${hidden ? ' aria-hidden="true"' : ''} class="hw-indicator-mark hw-badge" data-size="sm" data-tone="${tone}">${text}</span>`;
const indicatorDot = (tone: string) => `<span aria-hidden="true" class="hw-indicator-mark" data-dot="" data-tone="${tone}"></span>`;
const onPerson = (rest: string, attributes = '') => `<span class="hw-indicator"${attributes} data-placement="top-end"><b>SA</b>${rest}</span>`;
export const indicatorMarkup = {
  count: onPerson(`${indicatorMark('3')}<span class="hw-sr-only">3 open requests</span>`, ' data-anchor="circle"'),
  dot: `<span class="hw-indicator" data-placement="bottom-start"><b>SA</b>${indicatorDot('success')}<span class="hw-sr-only">Online</span></span>`,
  /** What stands on a button has no words of its own. */
  silent: onPerson(indicatorMark('3')),
  nothing: onPerson(''),
  alone: `<span class="hw-indicator" data-inline="">${indicatorMark('12', false)}</span>`,
  aloneWords: `<span class="hw-indicator" data-inline="">${indicatorMark('12', true, 'neutral')}<span class="hw-sr-only">12 open requests</span></span>`,
  empty: '<span class="hw-indicator" data-inline=""></span>',
} as const;

/** Badges with icons beside their text. */
const badgeIcon = (name: string) => `<span aria-hidden="true" class="hw-icon" data-icon="${name}"></span>`;
export const badgeMarkup = {
  before: `<span class="hw-badge" data-tone="success">${badgeIcon('checkmark-circle-02')}Verified</span>`,
  after: `<span class="hw-badge" data-tone="primary" data-variant="outline">Opens the municipality site${badgeIcon('link-square-02')}</span>`,
  plain: '<span class="hw-badge" data-tone="neutral">Draft</span>',
} as const;

/** A figure with every part. `chart`, `help`, `note` and `action` are what the application puts into the regions. */
export const openRequests = {
  label: 'Open requests', icon: 'file-01', value: '1,240', unit: 'requests', description: 'Since January', trend: '12%', trendDirection: 'up', trendLabel: 'Up:', trendTone: 'danger',
  chartLabel: 'Requests rose from 200 in January to 1,240 in June', chartPlacement: 'bottom',
} as const;
const statUnit = '<span class="hw-stat-unit">requests</span>', statPicture = `aria-label="${openRequests.chartLabel}" class="hw-stat-chart"`;
/** What stands inside the root. */
export const statMarkup = {
  full: '<span aria-hidden="true" class="hw-icon-background" data-size="sm" data-tone="primary" data-variant="featured"><span class="hw-icon" data-icon="file-01"></span></span>'
    + `<span class="hw-stat-label">Open requests</span><span class="hw-stat-label-end"><button>What counts?</button></span><strong class="hw-stat-value"><bdi>1,240</bdi> ${statUnit}</strong><p class="hw-stat-description">Since January</p>`
    + '<span class="hw-stat-trend" data-direction="up" data-tone="danger"><span aria-hidden="true" class="hw-icon" data-icon="arrow-up-02"></span><span class="hw-sr-only">Up: </span>12%</span>'
    + `<div ${statPicture} data-placement="bottom" role="img"><b>chart</b></div><p>Updated today</p><div class="hw-stat-actions"><a href="/requests">All requests</a></div>`,
  /** A rich unit before the value, a trend with words and no arrow, and a small chart. */
  start: `<span class="hw-stat-label">Fees</span><strong class="hw-stat-value"><span class="hw-stat-unit"><i class="hw-riyal" aria-hidden="true"></i></span> <bdi>90</bdi></strong><span class="hw-stat-trend" data-direction="none"><span class="hw-sr-only">Change: </span><b>3%</b> less than in May</span><div ${statPicture} role="img"><b>chart</b></div>`.replace('class="hw-riyal" aria-hidden="true"', 'aria-hidden="true" class="hw-riyal"'),
} as const;
