import { checkSingleLine, codeLines, createCleanup, foldedLines, hasText, observeCodeArea, revealFolded } from '@hawiyah/core/internal';
import { createCopyButton } from './copy-button.js';
import { emit, ensureId, named, ownText, remember, required, requireText, text } from './dom.js';
import { bindSettings } from './provider.js';

/** The texts and `visibleLines` fall back to `data-hw-*` attributes on the root. */
export interface CodeSnippetOptions {
  /** Name of the listing (data-hw-label), unless the markup names it. Required then. */
  label?: string;
  /** Name of the copy button (data-hw-copy-label), unless the markup names it. Required then. */
  copyLabel?: string;
  /** Status texts of the copy button (data-hw-copied-message and data-hw-failed-message), at the root or at the button. Required. */
  copiedMessage?: string;
  failedMessage?: string;
  /** Folds a longer block to this many lines (data-hw-visible-lines), with a button below it that the controller adds. */
  visibleLines?: number;
  /** The two texts of that button (data-hw-expand-label and data-hw-collapse-label). Required with `visibleLines`. */
  expandLabel?: string;
  collapseLabel?: string;
  /** Whether a block with `visibleLines` shows all lines at first; else the authored data-expanded, else false. */
  expanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
}
export interface CodeSnippetController { readonly expanded: boolean; setExpanded(expanded: boolean): void; destroy(): void }

/** Enhances an authored div.hw-code-snippet: its button copies the code, the listing is a stop for Tab only while it scrolls,
 * and a long block is folded. A copy button with data-hw="copy-button" has a controller of its own and keeps it. */
export function createCodeSnippet(root: HTMLElement, options: CodeSnippetOptions = {}): CodeSnippetController {
  const listing = required<HTMLElement>(root, '.hw-code-block-content'), copy = root.querySelector<HTMLElement>('.hw-copy:not([data-hw])');
  const scope = createCleanup(), code = () => listing.textContent ?? '', singleLine = root.dataset.variant === 'single-line';
  const visibleLines = options.visibleLines ?? Number(root.getAttribute('data-hw-visible-lines'));
  bindSettings(scope, root, 'CodeSnippet', () => render());
  if (singleLine) checkSingleLine(code(), { wrap: root.dataset.wrap === 'true', visibleLines: visibleLines || undefined });

  if (copy) {
    const given = (name: 'copiedMessage' | 'failedMessage') => { const own = ownText<string>(copy, name); return hasText(own) ? own : text(root, name, options[name]); };
    const source = copy.hasAttribute('data-hw-text') || copy.hasAttribute('data-hw-target') ? {} : { text: code };
    const button = createCopyButton(copy, { ...source, get label() { return text(root, 'copyLabel', options.copyLabel); }, get copiedMessage() { return given('copiedMessage'); }, get failedMessage() { return given('failedMessage'); } });
    scope.add(() => button.destroy());
  }

  if (singleLine || root.dataset.wrap !== 'true') {
    remember(scope, listing, ['tabindex', 'role', 'aria-label', 'aria-labelledby', 'data-overflow']);
    if (!named(listing)) { const label = text(root, 'label', options.label); if (requireText('CodeSnippet', 'label', label)) listing.setAttribute('aria-label', label!); }
    const stop = ['aria-label', 'aria-labelledby'].map(name => [name, listing.getAttribute(name)] as const).concat([['role', listing.getAttribute('role') ?? 'group'], ['tabindex', '0']]);
    scope.add(observeCodeArea(listing, ({ overflow, tabStop }) => {
      listing.dataset.overflow = overflow;
      for (const [name, value] of stop) if (tabStop && value !== null) listing.setAttribute(name, value); else listing.removeAttribute(name);
    }));
  }

  let expanded = options.expanded ?? root.dataset.expanded === 'true', more: HTMLElement | undefined;
  const LINES = '--hw-code-snippet-lines';
  remember(scope, root, ['data-expanded']); remember(scope, listing, ['style']);
  const toggle = root.ownerDocument.createElement('button');
  const render = () => {
    if (scope.destroyed) return;
    const folds = !singleLine && visibleLines >= 1, expandLabel = text(root, 'expandLabel', options.expandLabel), collapseLabel = text(root, 'collapseLabel', options.collapseLabel);
    const labelled = folds && [requireText('CodeSnippet', 'expandLabel', expandLabel, 'visibleLines is given'), requireText('CodeSnippet', 'collapseLabel', collapseLabel, 'visibleLines is given')].every(Boolean);
    const lines = labelled ? foldedLines(codeLines(code()).length, visibleLines) : undefined;
    if (!lines) { more?.remove(); more = undefined; delete root.dataset.expanded; listing.style.removeProperty(LINES); return; }
    if (!more) {
      more = root.ownerDocument.createElement('div'); more.className = 'hw-code-block-more';
      toggle.type = 'button'; toggle.className = 'hw-button'; toggle.dataset.variant = 'ghost'; toggle.dataset.size = 'sm'; toggle.setAttribute('aria-controls', ensureId(scope, listing, 'code'));
      more.append(toggle); root.append(more);
    }
    root.dataset.expanded = String(expanded); listing.style.setProperty(LINES, String(lines));
    toggle.setAttribute('aria-expanded', String(expanded)); toggle.textContent = expanded ? collapseLabel! : expandLabel!;
  };
  scope.add(() => more?.remove());
  render();
  const setExpanded = (next: boolean) => {
    if (scope.destroyed || next === expanded) return;
    expanded = next; render(); emit<'CodeSnippet'>(root, { expanded }); options.onExpandedChange?.(expanded);
  };
  scope.listen(toggle, 'click', () => { setExpanded(!expanded); if (!expanded) revealFolded(root); });
  // The page can write another piece of code into the listing, which has other lines.
  const Observer = root.ownerDocument.defaultView?.MutationObserver, observer = Observer && new Observer(render);
  observer?.observe(listing, { childList: true, characterData: true, subtree: true }); scope.add(() => observer?.disconnect());
  return { get expanded() { return expanded; }, setExpanded, destroy: () => scope.destroy() };
}
