// An unavailable item of a tree keeps its place for the keyboard in the four adapters, so their tests share these checks.
import { expect, it } from 'vitest';

export interface TreeGiven { id: string; label: string; disabled?: boolean; children?: readonly TreeGiven[] }
export interface MountedTree {
  container: HTMLElement;
  /** The items that the tree reported as chosen, and the open branches after each change. */
  chosen: string[]; opened: string[][];
  /** Runs `step` and lets the adapter show what came of it. */
  run(step: () => void): Promise<void>;
}
/** Unavailable are an open branch, a child, a closed branch and the last item. */
export const treeItems: TreeGiven[] = [
  { id: 'archive', label: 'Archive', disabled: true, children: [{ id: 'old', label: 'Old' }] },
  { id: 'requests', label: 'Requests', children: [{ id: 'draft', label: 'Draft', disabled: true }, { id: 'sent', label: 'Sent' }] },
  { id: 'locked', label: 'Locked', disabled: true, children: [{ id: 'inner', label: 'Inner' }] },
  { id: 'trash', label: 'Trash', disabled: true },
];
export const openBranches = ['archive', 'requests'];

const items = (container: ParentNode) => [...container.querySelectorAll<HTMLElement>('[role=treeitem]')].filter(item => !item.hidden);
const name = (item: Element | null) => document.getElementById(item?.getAttribute('aria-labelledby') ?? '')?.textContent;
const press = (key: string) => { document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); };

export function testUnavailableTreeItems(mount: (given: { disabled?: boolean }) => Promise<MountedTree>): void {
  it('[tabs-disabled-focusable] the keys reach an unavailable item of a tree, which says so and is neither chosen, opened nor closed', async () => {
    const { container, chosen, opened, run } = await mount({}), item = (label: string) => items(container).find(node => name(node) === label)!;
    const go = async (key: string) => { await run(() => press(key)); return name(document.activeElement); }, enter = () => items(container).filter(node => node.tabIndex === 0).map(name);
    expect(items(container).map(node => [name(node), node.getAttribute('aria-disabled')])).toEqual([['Archive', 'true'], ['Old', null], ['Requests', null], ['Draft', 'true'], ['Sent', null], ['Locked', 'true'], ['Trash', 'true']]);
    // Tab enters at an item that can be chosen, and the arrow keys go everywhere from there, without a jump from one end to the other.
    expect(enter()).toEqual(['Old']); await run(() => item('Old').focus()); expect(await go('ArrowUp')).toBe('Archive'); expect(enter()).toEqual(['Archive']); expect(await go('ArrowUp')).toBe('Archive');
    expect(await go('ArrowLeft')).toBe('Archive'); expect(await go('ArrowRight')).toBe('Old'); expect(await go('ArrowLeft')).toBe('Archive'); expect(await go('End')).toBe('Trash'); expect(await go('ArrowDown')).toBe('Trash'); expect(await go('Home')).toBe('Archive');
    for (const act of [() => press('Enter'), () => press(' '), () => item('Archive').click(), () => item('Archive').querySelector('button')!.click()]) await run(act);
    expect(chosen).toEqual([]); expect(opened).toEqual([]); expect(item('Archive').getAttribute('aria-selected')).toBe('false');
    // A child of an open branch, and a closed branch that a letter finds.
    await run(() => item('Requests').focus()); expect(await go('ArrowRight')).toBe('Draft'); expect(await go('l')).toBe('Locked'); expect(await go('ArrowRight')).toBe('Locked'); expect(opened).toEqual([]); expect(item('Locked').getAttribute('aria-expanded')).toBe('false');
    // The focus leaves the tree: Tab enters again at an item that can be chosen, the chosen one first.
    await run(() => item('Locked').blur()); expect(enter()).toEqual(['Old']); await run(() => { item('Sent').focus(); item('Sent').click(); }); expect(chosen).toEqual(['sent']); await run(() => press('ArrowDown')); expect(enter()).toEqual(['Locked']); await run(() => item('Locked').blur()); expect(enter()).toEqual(['Sent']);
  });

  it('[tabs-disabled-focusable] a tree that is unavailable as a whole stays out of the way of Tab', async () => {
    const { container, chosen, opened, run } = await mount({ disabled: true }), all = items(container); expect(all.map(node => node.tabIndex)).toEqual(all.map(() => -1)); expect(all.every(node => node.closest('[aria-disabled="true"]'))).toBe(true);
    await run(() => all[1]!.focus()); await run(() => press('ArrowDown')); await run(() => press('Enter')); await run(() => all[4]!.click()); expect(chosen).toEqual([]); expect(opened).toEqual([]);
  });
}
