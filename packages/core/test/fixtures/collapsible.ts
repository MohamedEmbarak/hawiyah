// The four adapters render the same collapsible part, so their tests run the same cases: each one mounts it in its own way.
import { expect, it, vi } from 'vitest';
import { giveBox } from './layout';

export interface CollapsibleProps { open?: boolean; disabled?: boolean }
export interface CollapsibleView {
  root: HTMLDetailsElement;
  /** The states that the component reported, in their order. */
  changes: boolean[];
  /** Does something as the reader or the browser would, and waits until the adapter has answered. */
  act(run: () => void): Promise<void>;
  /** What the application does later. In vanilla it calls the controller, which reports, and writes the attribute. */
  update(props: CollapsibleProps): Promise<void>;
}
export type MountCollapsible = (props: CollapsibleProps) => Promise<CollapsibleView>;
export const collapsibleText = { label: 'Requirements', content: 'A current licence.' };

const state = ({ root }: CollapsibleView) => { const summary = root.querySelector('summary')!; return [root.open, summary.getAttribute('aria-expanded'), root.dataset.hwExpanded]; };
const toggle = (details: HTMLDetailsElement, to: boolean) => { details.open = to; details.dispatchEvent(new Event('toggle')); };
/** Boxes and animations, which jsdom has not: the row is 48px high and the open part 200px. `at` is the height that a running
 * animation has reached. */
function watchMotion(root: HTMLDetailsElement) {
  const moves: { heights: unknown[]; duration: unknown; cancelled: boolean; finish(): void }[] = [], frame: { at?: number } = {};
  giveBox(root, () => ({ left: 0, top: 0, width: 300, height: frame.at ?? (root.open ? 200 : 48) })); giveBox(root.querySelector('summary')!, { left: 0, top: 0, width: 300, height: 48 });
  root.style.setProperty('--hw-duration-accordion', '300ms');
  root.animate = ((frames: Keyframe[], { duration }: KeyframeAnimationOptions) => {
    const animation = { onfinish: null as (() => void) | null, oncancel: null, cancel: vi.fn(() => { move.cancelled = true; frame.at = undefined; }) };
    const move = { heights: frames.map(({ height }) => height), duration, cancelled: false, finish: () => { frame.at = undefined; animation.onfinish?.(); } }; moves.push(move); return animation;
  }) as unknown as typeof root.animate;
  return { moves, frame };
}

export function collapsibleCases(mount: MountCollapsible): void {
  it('[collapsible-motion] a details element whose summary names its content, says whether it is open and reports each change once', async () => {
    const view = await mount({}), { root } = view, [summary, content] = [...root.children] as HTMLElement[];
    expect([root.localName, root.className, root.childElementCount]).toEqual(['details', 'hw-collapsible', 2]);
    expect([summary!.localName, summary!.className, summary!.textContent!.trim(), summary!.childElementCount]).toEqual(['summary', 'hw-collapsible-trigger', collapsibleText.label, 0]);
    expect([content!.localName, content!.className, content!.textContent!.trim()]).toEqual(['div', 'hw-collapsible-content', collapsibleText.content]);
    expect(content!.id).toBeTruthy(); expect(summary!.getAttribute('aria-controls')).toBe(content!.id); expect(state(view)).toEqual([false, 'false', 'false']);
    await view.act(() => summary!.click()); expect(state(view)).toEqual([true, 'true', 'true']); expect(content!.hasAttribute('inert')).toBe(false);
    // The browser opens and closes it by itself, for example when it finds text in it: nothing hides the closed part from that.
    await view.act(() => toggle(root, false)); expect([content!.hasAttribute('inert'), content!.hasAttribute('aria-hidden')]).toEqual([false, false]); await view.act(() => root.dispatchEvent(new Event('toggle'))); expect(state(view)).toEqual([false, 'false', 'false']); expect(view.changes).toEqual([true, false]);
  });

  it('[collapsible-motion] the part opens and closes in one movement, and a second press turns it round where it is', async () => {
    const view = await mount({}), { root } = view, summary = root.querySelector('summary')!, { moves, frame } = watchMotion(root);
    await view.act(() => summary.click()); expect(moves.map(({ heights, duration }) => [heights, duration])).toEqual([[['48px', '200px'], 300]]); expect(state(view)).toEqual([true, 'true', 'true']);
    frame.at = 120; await view.act(() => summary.click()); expect(moves[0]!.cancelled).toBe(true); expect(moves[1]!.heights).toEqual(['120px', '48px']);
    // It says at once that it closes, and is taken away when the movement has ended.
    expect(state(view)).toEqual([true, 'false', 'false']); moves[1]!.finish(); expect(state(view)).toEqual([false, 'false', 'false']); expect(view.changes).toEqual([true, false]);
  });

  it('[collapsible-motion] a disabled part keeps its state for the reader and for the browser, and the application opens it', async () => {
    const view = await mount({ disabled: true }), { root } = view, summary = root.querySelector('summary')!;
    expect(summary.getAttribute('aria-disabled')).toBe('true'); summary.focus(); expect(document.activeElement).toBe(summary);
    await view.act(() => summary.click()); await view.act(() => toggle(root, true)); expect(state(view)).toEqual([false, 'false', 'false']); expect(view.changes).toEqual([]);
    await view.update({ open: true }); expect(state(view)).toEqual([true, 'true', 'true']); await view.act(() => summary.click()); expect(state(view)[0]).toBe(true);
    await view.update({ disabled: false }); expect(summary.hasAttribute('aria-disabled')).toBe(false); await view.act(() => summary.click()); expect(state(view)[0]).toBe(false);
  });
}
