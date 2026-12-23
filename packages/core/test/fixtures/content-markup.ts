// The markup that the adapters render for the content components, and that an HTML author writes, with the values of the
// tests that compare them. Attributes are compared by name in order. What a framework adds for itself is left out: its own
// attributes, and the comments and empty text nodes it keeps as anchors.
const own = /^(?:data-v-.*|data-hw|ng.*|_ng.*)$/u;
export function contentMarkup(node: Node): string {
  if (node.nodeType === 3) return node.textContent!;
  if (node.nodeType !== 1) return '';
  const element = node as Element;
  const attributes = [...element.attributes].filter(({ name }) => !own.test(name)).map(({ name, value }) => ` ${name}="${value}"`).sort().join('');
  return `<${element.localName}${attributes}>${[...element.childNodes].map(contentMarkup).join('')}</${element.localName}>`;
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
