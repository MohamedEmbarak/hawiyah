// The four adapters render the same trail, so their tests share the items and what they read from the markup.

/** A trail of `count` pages: Home, then "Page 2" and so on. The last one is the page the reader is on. */
export const trailOf = (count: number) => Array.from({ length: count }, (_, index) => ({ label: index ? `Page ${index + 1}` : 'Home', ...(index < count - 1 ? { href: index ? `/page-${index + 1}` : '/' } : {}) }));
export const trailTexts = { label: 'Breadcrumb', expandLabel: 'Show every page of the path' };
/** Items of every kind: an icon, a link that is off, a text without an address, and the current page before the last item. */
export const mixedTrail = [
  { label: 'Home', href: '/', icon: 'home-01' }, { label: 'Services', href: '/services', icon: 'folder-01' }, { label: 'Licences', href: '/licences', disabled: true }, { label: 'Archive' }, { label: 'Renewal', href: '/renewal', current: true },
];

const words = (element: Element): string => [...element.childNodes].map(node => node.nodeType === Node.TEXT_NODE ? node.textContent : node instanceof HTMLElement ? (node.dataset.icon ? `[${node.dataset.icon}${node.dataset.directional === 'true' ? ' turns' : ''} ${node.dataset.size} ${node.getAttribute('aria-hidden')}]` : words(node)) : '').join('');
/** The trail in words: `link /page-2 Page 2`, with `- ` before an item of the middle, and the button as `more false Name`. */
export function readTrail(container: ParentNode) {
  const nav = container.querySelector<HTMLElement>('.hw-breadcrumb')!, list = nav.querySelector('ol')!, back = nav.querySelector<HTMLAnchorElement>('.hw-breadcrumb-back');
  const describe = (entry: Element): string => {
    const element = entry.firstElementChild!, middle = entry.hasAttribute('data-hw-middle') ? '- ' : '';
    if (entry.hasAttribute('data-hw-more')) return `more ${element.localName} ${element.getAttribute('type')} ${element.getAttribute('aria-expanded')} ${element.getAttribute('aria-label')} ${element.textContent}`;
    if (element.localName === 'a') return `${middle}link ${element.getAttribute('href')} ${words(element)}`;
    return `${middle}${element.getAttribute('aria-current') ?? (element.getAttribute('aria-disabled') === 'true' ? `off ${element.getAttribute('role')}` : 'text')} ${words(element)}`;
  };
  return {
    nav, list, back: back && `${back.getAttribute('href')} ${words(back)}`, backIsFirst: nav.firstElementChild === back, truncated: nav.dataset.truncated ?? 'no',
    items: [...list.children].map(describe), more: list.querySelector<HTMLButtonElement>('.hw-breadcrumb-more'), link: (text: string) => [...list.querySelectorAll('a')].find(link => link.textContent === text),
  };
}
const more = `more button button false ${trailTexts.expandLabel} …`;
/** What the adapters show of `trailOf`: three pages, five pages, six pages, and all six after the button was pressed. */
export const shownTrails = {
  three: { truncated: 'no', items: ['link / Home', 'link /page-2 Page 2', 'page Page 3'] },
  five: { truncated: 'no', items: ['link / Home', more, '- link /page-2 Page 2', '- link /page-3 Page 3', '- link /page-4 Page 4', 'page Page 5'] },
  six: { truncated: 'true', items: ['link / Home', more, '- link /page-2 Page 2', '- link /page-3 Page 3', '- link /page-4 Page 4', '- link /page-5 Page 5', 'page Page 6'] },
  whole: { truncated: 'no', items: ['link / Home', 'link /page-2 Page 2', 'link /page-3 Page 3', 'link /page-4 Page 4', 'link /page-5 Page 5', 'page Page 6'] },
  mixed: ['link / [home-01 sm true]Home', more, '- link /services [folder-01 sm true]Services', '- off link Licences', '- text Archive', 'page Renewal'],
};
