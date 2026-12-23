// What the adapters share for a piece of code: its lines, how many of them show, and whether the listing is a stop for Tab.
import { createCleanup } from './cleanup.js';
import { focusedBeside } from './dialog.js';
import { observeOverflow, type OverflowEdges } from './overflow.js';
import { hasText, warnInDevelopment } from './text.js';

/** The lines of the code, each with its line break, so that they are the whole code when they are joined. A break is a line
 * feed, as a browser reads it from the HTML of a server. A break at the end starts no further line. */
export function codeLines(code: string | null | undefined): string[] {
  return (code ?? '').replace(/\r\n?/g, '\n').match(/[^\n]*\n|[^\n]+$/g) ?? [];
}

/** How many lines show while the others are folded away; undefined when nothing has to be folded. */
export function foldedLines(total: number, visibleLines: number | undefined): number | undefined {
  const visible = Math.floor(visibleLines ?? 0);
  return visible >= 1 && total > visible ? visible : undefined;
}

/** After folding, the block can stand far above the visible part of the page, with the focus on its button. */
export function revealFolded(root: Element): void {
  root.scrollIntoView?.({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
}

/** Reports in development what the single-line form cannot show: `given` are the inputs that belong to the other form. */
export function checkSingleLine(code: string, given: Readonly<Record<string, unknown>>): void {
  const report = (name: string, problem: string) => warnInDevelopment(`CodeSnippet\u0000single-line\u0000${name}`, `Hawiyah: CodeSnippet with the variant "single-line" ${problem}; use the variant "multi-line".`);
  for (const [name, value] of Object.entries(given)) if (value === true || hasText(value)) report(name, `ignores "${name}"`);
  if (codeLines(code).length > 1) report('code', 'has a line break in its code');
}

export interface CodeArea {
  /** The sides that hide code, for `data-overflow`. */
  overflow: OverflowEdges;
  /** Whether Tab has to stop at the listing, which then has a role and a name. */
  tabStop: boolean;
}

/** Watches the listing: at once when it has a box, then with every change. It is a stop for Tab while it can be scrolled, and
 * as long as it has the focus, which would go to the page with the stop. The returned function ends it. */
export function observeCodeArea(area: HTMLElement, onChange: (state: CodeArea) => void): () => void {
  const scope = createCleanup(); let block: OverflowEdges = 'none', inline: OverflowEdges | undefined, last: CodeArea | undefined;
  const report = () => {
    if (!inline || scope.destroyed) return;
    const tabStop = inline !== 'none' || block !== 'none' || focusedBeside(area) === area;
    if (last?.overflow === inline && last.tabStop === tabStop) return;
    last = { overflow: inline, tabStop }; onChange(last);
  };
  // An application can limit the height as well, so both directions count.
  scope.add(observeOverflow(area, { axis: 'block', onChange: edges => { block = edges; report(); } }).destroy);
  scope.add(observeOverflow(area, { onChange: edges => { inline = edges; report(); } }).destroy);
  scope.listen(area, 'blur', report);
  return scope.destroy;
}
