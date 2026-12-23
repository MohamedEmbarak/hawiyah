import { describe, expect, it } from 'vitest';
import { list, sheet, sheets } from './cascade';

const css = sheet('print.css').trim();
/** The blocks at the outermost level of a sheet, as [what stands before the brace, what stands in it]. */
function blocks(text: string): [string, string][] {
  const found: [string, string][] = [];
  for (let at = 0, start = 0, depth = 0, open = 0; at < text.length; at += 1) {
    if (text[at] === '{') { if (!depth) open = at; depth += 1; }
    else if (text[at] === '}') { depth -= 1; if (!depth) { found.push([text.slice(start, open).trim(), text.slice(open + 1, at).trim()]); start = at + 1; } }
  }
  return found;
}
const paper = blocks(blocks(css).find(([query]) => query === '@media print')![1]);
/** The selectors of the rules in `rules` that hold a declaration. */
const selectors = (rules: [string, string][], declaration: string) => rules.filter(([, body]) => body.includes(declaration)).flatMap(([selector]) => list(selector));
const leftOut = selectors(paper, 'display: none !important').filter((selector) => selector.includes('data-hw-print'));
const isLeftOut = (html: string) => {
  document.body.innerHTML = html;
  const part = document.querySelector('[data-part]') ?? document.body.firstElementChild!;
  return leftOut.some((selector) => part.matches(selector));
};

describe('The printed page', () => {
  it('stands last and speaks about paper alone', () => {
    expect(sheets.at(-1)).toBe('print.css');
    expect(blocks(css).map(([query]) => query)).toEqual(['@media not print', '@media print']);
  });

  // Every part that the plan of 1.0 names, with the class that it has or will have.
  it.each([
    ['skip link', '<a class="hw-skip-link" href="#main">Skip</a>'],
    ['SiteVerification', '<aside class="hw-site-verification"></aside>'],
    ['SecondaryNav', '<nav class="hw-secondary-nav"></nav>'],
    ['SideNavigation', '<nav class="hw-side-navigation"></nav>'],
    ['NavigationDrawer', '<dialog class="hw-dialog hw-drawer hw-navigation-drawer"></dialog>'],
    ['MobileTopBar', '<header class="hw-mobile-top-bar"></header>'],
    ['Breadcrumb', '<nav class="hw-breadcrumb"></nav>'],
    ['navigation of PortalHeader', '<header class="hw-portal-header"><nav data-part></nav></header>'],
    ['tools of PortalHeader', '<header class="hw-portal-header"><div class="hw-portal-header-actions" data-part></div></header>'],
    ['link lists of PortalFooter', '<footer class="hw-portal-footer"><div class="hw-portal-footer-main" data-part></div></footer>'],
    ['CookieConsent', '<section class="hw-cookie-consent"></section>'],
    ['ToastRegion', '<section class="hw-toast-region"></section>'],
    ['Feedback', '<form class="hw-feedback"></form>'],
    ['RatingFeedback', '<form class="hw-rating-feedback"></form>'],
    ['Pagination', '<nav class="hw-pagination"></nav>'],
    ['FilterPanel', '<search class="hw-filter-panel"></search>'],
    ['Toolbar', '<div class="hw-toolbar" role="toolbar"></div>'],
    ['ActionBar', '<div class="hw-action-bar"></div>'],
    ['CopyButton', '<span class="hw-copy"></span>'],
    ['ShareButton', '<div class="hw-share-button"></div>'],
    ['DisplaySettings', '<div class="hw-display-settings"></div>'],
    ['QuickExit', '<div class="hw-quick-exit"></div>'],
    ['FloatingButton', '<div class="hw-floating-button"></div>'],
    ['field of Conversation', '<section class="hw-conversation"><form class="hw-conversation-form" data-part></form></section>'],
    ['suggestions of Conversation', '<section class="hw-conversation"><div class="hw-conversation-suggestions" data-part></div></section>'],
    ['Button', '<button class="hw-button"></button>'],
    ['arrows of Carousel', '<section class="hw-carousel"><div class="hw-carousel-controls" data-part></div></section>'],
    ['open Menu', '<div class="hw-menu"><button class="hw-button"></button><div role="menu" data-part></div></div>'],
    ['open Popover', '<div class="hw-popover"><button class="hw-button"></button><div data-hw-panel data-part></div></div>'],
    ['open list of Combobox', '<div class="hw-combobox"><input><ul class="hw-listbox" data-part></ul></div>'],
    ['a part with data-hw-print="hide"', '<section class="hw-card" data-hw-print="hide"></section>'],
  ])('leaves out: %s', (_, html) => {
    expect(isLeftOut(html)).toBe(true);
  });

  it.each([
    ['the brand of PortalHeader', '<header class="hw-portal-header"><a class="hw-portal-brand" data-part></a></header>'],
    ['the legal line of PortalFooter', '<footer class="hw-portal-footer"><div class="hw-portal-footer-bottom" data-part></div></footer>'],
    ['the row with the head of ResultsView, which has the class of Toolbar', '<div class="hw-toolbar"></div>'],
    ['a link with the look of a button', '<a class="hw-button" href="/apply"></a>'],
    ['the name of a column that sorts', '<table class="hw-table"><tr><th><button class="hw-button" data-part></button></th></tr></table>'],
    ['the chosen option of ToggleGroup', '<div class="hw-toggle-group"><button class="hw-button" data-part></button></div>'],
    ['a value that is shown beside its copy button', '<span class="hw-copy" data-show-value></span>'],
    ['a side navigation with data-hw-print="show"', '<nav class="hw-side-navigation" data-hw-print="show"></nav>'],
    ['the same on the element of Angular', '<hw-side-navigation data-hw-print="show"><nav class="hw-side-navigation" data-part></nav></hw-side-navigation>'],
  ])('prints: %s', (_, html) => {
    expect(isLeftOut(html)).toBe(false);
  });

  it('leaves out a button that lies deeper in a part that is shown', () => {
    expect(isLeftOut('<section class="hw-card" data-hw-print="show"><footer><button class="hw-button" data-part></button></footer></section>')).toBe(true);
  });

  it('hides what is for paper alone on every other medium', () => {
    const [[selector, body]] = blocks(blocks(css).find(([query]) => query === '@media not print')![1]) as [[string, string]];
    expect(selector).toBe("[data-hw-print='only']"); expect(body).toBe('display: none !important;');
  });

  // A new bar that stays in view needs a decision for paper: here, or by a rule inside `@media screen` in its own sheet.
  it('takes back or leaves out each part that stays in view while the page scrolls', () => {
    const still = selectors(paper, 'position: static').join(' '), modal = paper.find(([selector]) => selector.startsWith(':root:has('))![1];
    const answers = (selector: string) => ["[data-variant='sticky']", '[data-sticky'].some((state) => selector.includes(state) && still.includes(state))
      || [...selector.matchAll(/\.hw-[\w-]+/g)].some(([name]) => leftOut.concat(modal).some((part) => part.split(/[\s,()]+/).some((word) => word === name)));
    const open = sheets.filter((name) => name !== 'print.css').flatMap((name) => {
      const screen = blocks(sheet(name)).filter(([query]) => query.startsWith('@media screen')).map(([, body]) => body).join('\n');
      return [...sheet(name).matchAll(/([^{};]+)\{[^{}]*position: (?:sticky|fixed)/g)].map((match) => match[1]!.trim()).filter((selector) => !screen.includes(selector) && !answers(selector)).map((selector) => `${name}: ${selector}`);
    });
    expect(open).toEqual([]);
  });
});
