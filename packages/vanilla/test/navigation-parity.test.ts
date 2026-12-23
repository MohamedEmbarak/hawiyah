// @vitest-environment jsdom
import { resetTextWarnings } from '@hawiyah/core';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDialog, createMenu, createPopover, createTreeView } from '../src/index.js';

// Vanilla fixtures of the cross-adapter Menu, Popover and TreeView cases: the documented authored markup and its controllers.
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { document.body.innerHTML = ''; vi.useRealTimers(); vi.restoreAllMocks(); });
function mount(markup: string): HTMLElement { document.body.innerHTML = markup; return document.body.firstElementChild as HTMLElement; }
function key(node: Element, key: string) { const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }); node.dispatchEvent(event); return event; }
const text = () => document.activeElement?.textContent;
const source = (file: string) => readFileSync(join(process.cwd(), 'packages/vanilla/src', file), 'utf8');

describe('menu', () => {
  const menu = () => mount('<div><div class="hw-menu" data-hw="menu"><button class="hw-button" type="button" data-hw-trigger>Request actions</button><div class="hw-menu-content" data-hw-panel role="menu" aria-label="Request actions" hidden><button class="hw-menu-item" type="button" role="menuitem" data-hw-value="edit">Edit</button><button class="hw-menu-item" type="button" role="menuitem" data-hw-value="archive" disabled>Archive</button><button class="hw-menu-item" type="button" role="menuitem" data-hw-value="delete">Delete</button><button class="hw-menu-item" type="button" role="menuitem" data-hw-value="download">Download</button><a class="hw-menu-item" role="menuitem" data-hw-value="help" href="#help">Help</a></div></div><button type="button" id="after">After</button></div>').firstElementChild as HTMLElement;
  it('[SHAPE-02] an activation reports the action before the closing, as the framework adapters do', () => {
    const root = menu(); const log: string[] = []; const controller = createMenu(root, { onAction: value => log.push(`action=${value}`), onOpenChange: open => log.push(`open=${open}`) });
    controller.show(); log.length = 0; root.querySelector<HTMLElement>('[data-hw-value="edit"]')!.click();
    expect(log).toEqual(['action=edit', 'open=false']); expect(document.activeElement).toBe(root.querySelector('[data-hw-trigger]')); controller.destroy();
  });
  it('[SHAPE-01] [SHAPE-02] the documented structure; an action reports its value once, a link keeps its href, a disabled item reports nothing', () => {
    const root = menu(); const action = vi.fn(); const details: unknown[] = []; root.addEventListener('hw:change', event => details.push((event as CustomEvent).detail));
    const controller = createMenu(root, { onAction: action }); const panel = root.querySelector('.hw-menu-content')!;
    expect(panel.getAttribute('role')).toBe('menu'); expect([...panel.children].map(node => node.localName + '.' + node.className)).toEqual(['button.hw-menu-item', 'button.hw-menu-item', 'button.hw-menu-item', 'button.hw-menu-item', 'a.hw-menu-item']);
    controller.show(); root.querySelector<HTMLElement>('[data-hw-value="edit"]')!.click(); expect(action.mock.calls).toEqual([['edit']]);
    controller.show(); root.querySelector<HTMLElement>('[data-hw-value="archive"]')!.click(); expect(action).toHaveBeenCalledTimes(1);
    controller.show(); const link = root.querySelector<HTMLAnchorElement>('a')!; link.addEventListener('click', event => event.preventDefault()); link.click();
    expect(action.mock.calls).toEqual([['edit'], ['help']]); expect(link.getAttribute('href')).toBe('#help');
    expect(details.filter(detail => !('open' in (detail as object)))).toEqual([{ action: 'edit' }, { action: 'help' }]); controller.destroy();
  });
  it('[SHAPE-03] [STATE-06] MenuOptions has onAction and onOpenChange and no onSelect; hw:change carries {open}', () => {
    const declaration = source('menu.ts').match(/export interface MenuOptions \{[^}]*\}/u)![0];
    expect(declaration).toContain('onAction'); expect(declaration).toContain('onOpenChange'); expect(declaration).not.toContain('onSelect');
    const root = menu(); const opened = vi.fn(); const details: unknown[] = []; root.addEventListener('hw:change', event => details.push((event as CustomEvent).detail));
    const controller = createMenu(root, { onOpenChange: opened }); controller.show(); controller.close();
    expect(opened.mock.calls).toEqual([[true], [false]]); expect(details).toEqual([{ open: true }, { open: false }]); controller.destroy();
  });
  it('[MENU-01] keyboard: open on the first or last enabled item, skip the disabled one, Escape and Tab close', () => {
    const root = menu(); const controller = createMenu(root); const trigger = root.querySelector<HTMLElement>('[data-hw-trigger]')!;
    trigger.focus(); key(trigger, 'ArrowDown'); expect(text()).toBe('Edit'); key(document.activeElement!, 'ArrowDown'); expect(text()).toBe('Delete');
    key(document.activeElement!, 'End'); expect(text()).toBe('Help'); key(document.activeElement!, 'Home'); expect(text()).toBe('Edit');
    key(document.activeElement!, 'Escape'); expect(controller.open).toBe(false); expect(document.activeElement).toBe(trigger);
    key(trigger, 'ArrowUp'); expect(text()).toBe('Help'); const tab = key(document.activeElement!, 'Tab');
    expect(controller.open).toBe(false); expect(tab.defaultPrevented).toBe(false); expect(text()).toBe('Help'); controller.destroy();
  });
  it('[TYPE-10] [TYPE-12] [TYPE-13] a letter moves to the next match; a repeated letter cycles; no match keeps the default action', () => {
    vi.useFakeTimers(); const root = menu(); const controller = createMenu(root); const trigger = root.querySelector<HTMLElement>('[data-hw-trigger]')!;
    key(trigger, 'ArrowDown'); key(document.activeElement!, 'd'); expect(text()).toBe('Delete'); key(document.activeElement!, 'd'); expect(text()).toBe('Download');
    vi.advanceTimersByTime(600); const miss = key(document.activeElement!, 'z'); expect(text()).toBe('Download'); expect(miss.defaultPrevented).toBe(false);
    vi.advanceTimersByTime(600); key(document.activeElement!, 'a'); expect(text()).toBe('Download'); controller.destroy();
  });
  it('[TYPE-14] closing the menu clears the typed text', () => {
    vi.useFakeTimers(); const root = mount('<div class="hw-menu"><button type="button" data-hw-trigger>Actions</button><div data-hw-panel role="menu" aria-label="Actions" hidden><button role="menuitem">Alpha</button><button role="menuitem">Beta</button><button role="menuitem">Ab</button></div></div>');
    const controller = createMenu(root); const trigger = root.querySelector<HTMLElement>('[data-hw-trigger]')!;
    key(trigger, 'ArrowDown'); key(document.activeElement!, 'a'); key(document.activeElement!, 'Escape'); key(trigger, 'ArrowDown'); key(document.activeElement!, 'b');
    expect(text()).toBe('Beta'); controller.destroy();
  });
  it('[FOCUS-07] [FOCUS-08] focus moved outside by script closes the menu without moving focus back; focusout to nowhere keeps it open', () => {
    const root = menu(); const opened = vi.fn(); const controller = createMenu(root, { onOpenChange: opened }); controller.show();
    root.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null })); expect(controller.open).toBe(true); expect(opened).toHaveBeenCalledTimes(1);
    const after = document.getElementById('after')!; after.focus(); expect(controller.open).toBe(false); expect(document.activeElement).toBe(after); controller.destroy();
  });
  it('[MENU-05] an action that opens a dialog: closing the dialog returns focus to the menu trigger', () => {
    // jsdom has no modal dialog: showModal focuses the first control, as a browser does.
    const root = menu(); const dialogElement = document.createElement('dialog'); dialogElement.innerHTML = '<button type="button">Confirm</button>'; document.body.append(dialogElement);
    Object.assign(dialogElement, { showModal() { dialogElement.open = true; dialogElement.querySelector('button')!.focus(); }, close() { dialogElement.open = false; dialogElement.dispatchEvent(new Event('close')); } });
    const dialog = createDialog(dialogElement); const controller = createMenu(root, { onAction: () => dialog.show() }); const trigger = root.querySelector<HTMLElement>('[data-hw-trigger]')!;
    controller.show(); root.querySelector<HTMLElement>('[data-hw-value="delete"]')!.click();
    expect(controller.open).toBe(false); expect(document.activeElement?.textContent).toBe('Confirm');
    dialog.close(); expect(document.activeElement).toBe(trigger); dialog.destroy(); controller.destroy();
  });
  it('[MENU-06] an action reports open=false once, also when the action moves focus out of the menu', () => {
    const root = menu(); const log: string[] = []; const controller = createMenu(root, { onAction: value => { log.push(`action=${value}`); document.getElementById('after')!.focus(); }, onOpenChange: open => log.push(`open=${open}`) });
    controller.show(); log.length = 0; root.querySelector<HTMLElement>('[data-hw-value="edit"]')!.click();
    expect(log).toEqual(['action=edit', 'open=false']); controller.destroy();
  });
  it('[MENU-07] an Escape that the application has cancelled leaves the menu open', () => {
    const root = menu(); const opened = vi.fn(); const controller = createMenu(root, { onOpenChange: opened }); controller.show();
    const item = document.activeElement!; item.addEventListener('keydown', event => event.preventDefault());
    key(item, 'Escape'); expect(controller.open).toBe(true); expect(opened.mock.calls).toEqual([[true]]); controller.destroy();
  });
});

describe('popover', () => {
  const popover = () => mount('<div><div class="hw-popover" data-hw="popover"><button class="hw-button" type="button" data-hw-trigger>Service information</button><div class="hw-popover-panel" data-hw-panel role="region" aria-label="Service information" hidden><label><input type="checkbox"> Remember</label><button type="button" data-hw-close>Close</button></div></div><button type="button" id="after">After</button></div>').firstElementChild as HTMLElement;
  it('[FOCUS-06] [FOCUS-08] Tab out of the panel closes it once without moving focus; focusout to nowhere keeps it open', () => {
    const root = popover(); const changed = vi.fn(); const controller = createPopover(root, { onOpenChange: changed }); controller.show(); changed.mockClear();
    root.querySelector('input')!.focus(); root.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null })); expect(controller.open).toBe(true);
    root.querySelector<HTMLElement>('[data-hw-close]')!.focus(); document.getElementById('after')!.focus();
    expect(controller.open).toBe(false); expect(root.querySelector('[data-hw-trigger]')!.getAttribute('aria-expanded')).toBe('false'); expect(root.querySelector<HTMLElement>('[data-hw-panel]')!.hidden).toBe(true);
    expect(document.activeElement!.id).toBe('after'); expect(changed.mock.calls).toEqual([[false]]); controller.destroy();
  });
  it('[FOCUS-05] Escape with focus outside the popover changes nothing', () => {
    const root = popover(); const changed = vi.fn(); const after = document.getElementById('after')!; after.focus();
    const controller = createPopover(root, { onOpenChange: changed }); controller.show(); changed.mockClear();
    key(after, 'Escape'); expect(controller.open).toBe(true); expect(document.activeElement).toBe(after); expect(changed).not.toHaveBeenCalled(); controller.destroy();
  });
  it('[POPOVER-01] Escape in the panel or on the trigger closes and focuses the trigger, also when opened by script', () => {
    const root = popover(); const controller = createPopover(root); const trigger = root.querySelector<HTMLElement>('[data-hw-trigger]')!;
    controller.show(); root.querySelector('input')!.focus(); key(document.activeElement!, 'Escape'); expect(controller.open).toBe(false); expect(document.activeElement).toBe(trigger);
    trigger.click(); trigger.focus(); key(trigger, 'Escape'); expect(controller.open).toBe(false); expect(document.activeElement).toBe(trigger); controller.destroy();
  });
  it('[POPOVER-06] Escape in a popover inside a popover closes the inner one only; the next Escape closes the outer one', () => {
    const root = mount('<div class="hw-popover"><button type="button" data-hw-trigger>Outer</button><div class="hw-popover-panel" data-hw-panel role="region" aria-label="Outer" hidden><div class="hw-popover"><button type="button" data-hw-trigger>Inner</button><div class="hw-popover-panel" data-hw-panel role="region" aria-label="Inner" hidden><button type="button" id="deep">Deep</button></div></div></div></div>');
    const nested = root.querySelector<HTMLElement>('.hw-popover-panel .hw-popover')!; const inner = createPopover(nested); const outer = createPopover(root);
    const [outerTrigger, innerTrigger] = [...root.querySelectorAll<HTMLElement>('[data-hw-trigger]')];
    outer.show(); inner.show(); document.getElementById('deep')!.focus();
    key(document.activeElement!, 'Escape'); expect([outer.open, inner.open]).toEqual([true, false]); expect(document.activeElement).toBe(innerTrigger);
    key(document.activeElement!, 'Escape'); expect([outer.open, inner.open]).toEqual([false, false]); expect(document.activeElement).toBe(outerTrigger);
    inner.destroy(); outer.destroy();
  });
  it('[POPOVER-05] an Escape that a control inside the panel has cancelled leaves the popover open', () => {
    const root = popover(); const changed = vi.fn(); const controller = createPopover(root, { onOpenChange: changed }); controller.show(); changed.mockClear();
    const input = root.querySelector('input')!; input.addEventListener('keydown', event => { if (event.key === 'Escape') event.preventDefault(); }); input.focus();
    key(input, 'Escape'); expect(controller.open).toBe(true); expect(document.activeElement).toBe(input); expect(changed).not.toHaveBeenCalled(); controller.destroy();
  });
  it('[POPOVER-02] the panel is div.hw-popover-panel[role=region] with the application content only', () => {
    const root = popover(); const controller = createPopover(root); const panel = root.querySelector('[data-hw-panel]')!;
    expect(panel.localName).toBe('div'); expect(panel.className).toBe('hw-popover-panel'); expect(panel.getAttribute('role')).toBe('region');
    expect([...panel.children].map(node => node.localName)).toEqual(['label', 'button']); expect(panel.querySelector('h1, h2, h3, h4')).toBeNull(); controller.destroy();
  });
});

describe('focus when a popup closes', () => {
  /** A field beside a popup whose content holds one control. */
  const popup = (kind: string) => {
    const page = mount(`<div><input id="field"><div class="hw-popup"><button type="button" data-hw-trigger>Actions</button><div data-hw-panel ${kind === 'menu' ? 'role="menu"' : ''} aria-label="Actions" hidden><button type="button" ${kind === 'menu' ? 'role="menuitem"' : ''}>Archive</button></div></div></div>`);
    const root = page.querySelector<HTMLElement>('.hw-popup')!, inside = root.querySelector<HTMLElement>('[data-hw-panel] button')!;
    const controller = (kind === 'menu' ? createMenu : createPopover)(root);
    return { controller, inside, field: page.querySelector<HTMLElement>('#field')!, enter: () => { controller.show(); inside.focus(); expect(document.activeElement).toBe(inside); } };
  };
  it.each(['menu', 'popover'])('[FOCUS-09] %s: focus inside returns to the trigger, unless close(false) says otherwise', kind => {
    const { controller, enter } = popup(kind);
    enter(); controller.close(); expect(controller.open).toBe(false); expect(text()).toBe('Actions');
    enter(); controller.close(false); expect(text()).toBe('Archive'); enter(); controller.close(true); expect(text()).toBe('Actions'); controller.destroy();
  });
  it.each(['menu', 'popover'])('[FOCUS-10] %s: a press outside does not send the reader back to the trigger', kind => {
    const { controller, enter } = popup(kind); enter(); document.body.dispatchEvent(new Event('pointerdown', { bubbles: true })); expect(controller.open).toBe(false); expect(text()).toBe('Archive'); controller.destroy();
  });
  it('[FOCUS-10] popover: focus in another field stays there when the popover closes', () => {
    const { controller, field } = popup('popover'); field.focus(); controller.show(); controller.close(); expect(controller.open).toBe(false); expect(document.activeElement).toBe(field);
    controller.show(); controller.close(true); expect(text()).toBe('Actions'); controller.destroy();
  });
});

describe('tree view', () => {
  const tree = (attrs = 'data-hw-expand-label="Expand {label}" data-hw-collapse-label="Collapse {label}"', toggleName = '') => mount(`<ul class="hw-tree-view" data-hw="tree-view" role="tree" aria-label="Documents" ${attrs}><li class="hw-tree-item" role="treeitem" data-hw-value="business"><button class="hw-tree-toggle" type="button" data-hw-tree-toggle ${toggleName}><span class="hw-icon" data-icon="add-01" data-size="sm" aria-hidden="true"></span></button><span data-hw-tree-label>Business</span></li><li class="hw-tree-item" role="treeitem" data-hw-value="license" aria-level="2"><span data-hw-tree-label>License</span></li><li class="hw-tree-item" role="treeitem" data-hw-value="lease" aria-level="2"><span data-hw-tree-label>Lease</span></li><li class="hw-tree-item" role="treeitem" data-hw-value="letters"><span data-hw-tree-label>Letters</span></li><li class="hw-tree-item" role="treeitem" data-hw-value="lists"><span data-hw-tree-label>Lists</span></li></ul>`);
  const toggle = (root: HTMLElement) => root.querySelector<HTMLButtonElement>('.hw-tree-toggle')!;
  it('[TREE-03] a branch toggle is out of the tab order and named and drawn after its state; a leaf has none', () => {
    const root = tree(); const controller = createTreeView(root); const button = toggle(root);
    expect(button.tabIndex).toBe(-1); expect(button.getAttribute('aria-label')).toBe('Expand Business'); expect(button.querySelector('.hw-icon')!.getAttribute('data-icon')).toBe('arrow-down-01');
    controller.toggle('business'); expect(button.getAttribute('aria-label')).toBe('Collapse Business'); expect(button.querySelector('.hw-icon')!.getAttribute('data-icon')).toBe('arrow-down-01');
    expect(root.querySelector('[data-hw-value="letters"] button')).toBeNull(); controller.destroy(); expect(button.hasAttribute('aria-label')).toBe(false); expect(button.querySelector('.hw-icon')!.getAttribute('data-icon')).toBe('add-01');
  });
  // TREE-07 is vanilla only: React, Vue and Angular render the rows from the items data, so no authored row can lose its aria-level.
  it('[TREE-07] an item with a toggle or aria-expanded and no child item after it gives one development warning', () => {
    const markup = '<ul data-hw="tree-view" role="tree" aria-label="Documents" data-hw-expand-label="Expand {label}" data-hw-collapse-label="Collapse {label}"><li role="treeitem" data-hw-value="one" aria-expanded="true"><button class="hw-tree-toggle" type="button" data-hw-tree-toggle tabindex="-1"></button><span data-hw-tree-label>One</span></li><li role="treeitem" data-hw-value="two"><span data-hw-tree-label>Two</span></li><li role="treeitem" data-hw-value="three" aria-expanded="false"><span data-hw-tree-label>Three</span></li></ul>';
    const lines = () => (warn.mock.calls as unknown[][]).map(call => String(call[0])).filter(message => message.includes('aria-level'));
    let controller = createTreeView(mount(markup)); expect(lines()).toEqual(['Hawiyah: TreeView item "one" has a toggle or aria-expanded but no child item after it. Give each child item its aria-level; the toggle does nothing without one.']); controller.destroy();
    controller = createTreeView(mount(markup)); expect(lines()).toHaveLength(1); controller.destroy();
    warn.mockClear(); controller = createTreeView(tree()); expect(lines()).toEqual([]); controller.destroy();
  });
  it('[TREE-04] the toggle expands without selecting, notifies once and focuses the item; Tab never lands on it', () => {
    const root = tree(); const expanded = vi.fn(); const changed = vi.fn(); const controller = createTreeView(root, { onExpandedChange: expanded, onValueChange: changed });
    toggle(root).click(); expect(expanded.mock.calls).toEqual([[['business']]]); expect(changed).not.toHaveBeenCalled(); expect(controller.value).toBe('');
    expect(document.activeElement).toBe(root.querySelector('[data-hw-value="business"]'));
    expect([...root.querySelectorAll<HTMLElement>('[tabindex="0"]')].map(node => node.localName)).toEqual(['li']); controller.destroy();
  });
  it('[TREE-08] ArrowUp on the first item and ArrowDown on the last keep focus there', () => {
    const root = tree(); const controller = createTreeView(root); const first = root.querySelector<HTMLElement>('[role="treeitem"]')!; first.focus();
    key(first, 'ArrowUp'); expect(document.activeElement).toBe(first);
    key(first, 'ArrowRight'); key(first, 'End'); const last = document.activeElement!; expect(last).not.toBe(first); key(last, 'ArrowDown'); expect(document.activeElement).toBe(last); controller.destroy();
  });
  it('[TREE-01] the flat list is indented by --hw-tree-depth and hides the rows of a collapsed branch', () => {
    const root = tree(); const before = root.outerHTML; const controller = createTreeView(root); const rows = () => [...root.querySelectorAll<HTMLElement>('[role=treeitem]')];
    expect(rows().map(item => [item.style.getPropertyValue('--hw-tree-depth'), item.style.paddingInlineStart, item.hidden])).toEqual([['0', '', false], ['1', '', true], ['1', '', true], ['0', '', false], ['0', '', false]]);
    controller.toggle('business'); expect(rows().map(item => item.hidden)).toEqual([false, false, false, false, false]); expect(root.querySelector('[role=group]')).toBeNull();
    controller.destroy(); expect(root.outerHTML).toBe(before);
  });
  it('[TREE-05] a tree item is named by its label alone and holds no other text (WCAG 2.5.3)', () => {
    const root = tree(); const controller = createTreeView(root, { expanded: ['business'] });
    for (const item of root.querySelectorAll('[role=treeitem]')) { const name = document.getElementById(item.getAttribute('aria-labelledby')!)!.textContent; expect(name).toBe(item.querySelector('[data-hw-tree-label]')!.textContent); expect(item.textContent!.trim()).toBe(name); expect(item.querySelector('[role=treeitem]')).toBeNull(); }
    controller.destroy(); expect(root.querySelector('[aria-labelledby]')).toBeNull();
  });
  it('[TEXT-01] a missing expand label leaves the toggle unnamed with one warning; an authored name stays without a warning', () => {
    let root = tree(''); let controller = createTreeView(root);
    expect(toggle(root).hasAttribute('aria-label')).toBe(false); expect(warn.mock.calls.filter(([message]: unknown[]) => String(message).includes('TreeView requires "getExpandLabel"'))).toHaveLength(1); controller.destroy();
    warn.mockClear(); resetTextWarnings(); root = tree('', 'aria-label="Show business documents"'); controller = createTreeView(root);
    expect(toggle(root).getAttribute('aria-label')).toBe('Show business documents'); expect(warn).not.toHaveBeenCalled(); controller.destroy();
  });
  it('[RO-04] a read-only tree expands and collapses and selects nothing', () => {
    const root = tree(); root.dataset.hwReadonly = 'true'; const changed = vi.fn(); const controller = createTreeView(root, { onValueChange: changed });
    toggle(root).click(); expect(controller.expanded).toEqual(['business']); const item = root.querySelector<HTMLElement>('[data-hw-value="business"]')!; item.focus();
    key(item, 'ArrowLeft'); expect(controller.expanded).toEqual([]); key(item, 'ArrowRight'); expect(controller.expanded).toEqual(['business']);
    key(item, 'Enter'); expect(changed).not.toHaveBeenCalled(); controller.destroy();
  });
  it('[TYPE-11] [TYPE-12] [TYPE-13] type-ahead searches visible nodes, cycles on a repeated letter and keeps unmatched keys', () => {
    vi.useFakeTimers(); const root = tree(); const controller = createTreeView(root); const first = root.querySelector<HTMLElement>('[data-hw-value="business"]')!; first.focus();
    key(first, 'l'); expect(document.activeElement!.getAttribute('data-hw-value')).toBe('letters'); key(document.activeElement!, 'l'); expect(document.activeElement!.getAttribute('data-hw-value')).toBe('lists');
    vi.advanceTimersByTime(600); const miss = key(document.activeElement!, 'z'); expect(miss.defaultPrevented).toBe(false); expect(document.activeElement!.getAttribute('data-hw-value')).toBe('lists'); controller.destroy();
  });
  it('[SHAPE-01] [STATE-06] [SHAPE-03] the expanded option and state: levels, positions and hw:change {expanded}', () => {
    const root = tree(); const details: unknown[] = []; root.addEventListener('hw:change', event => details.push((event as CustomEvent).detail));
    const controller = createTreeView(root, { expanded: ['business'] });
    expect([...root.querySelectorAll('[role=treeitem]')].map(item => [item.getAttribute('aria-level'), item.getAttribute('aria-posinset'), item.getAttribute('aria-setsize'), item.getAttribute('aria-expanded')])).toEqual([['1', '1', '3', 'true'], ['2', '1', '2', null], ['2', '2', '2', null], ['1', '2', '3', null], ['1', '3', '3', null]]);
    expect(controller.expanded).toEqual(['business']); controller.toggle('business'); expect(details).toEqual([{ expanded: [] }]);
    expect(source('tree-view.ts').match(/export interface TreeViewOptions \{[\s\S]*?\n\}/u)![0]).not.toContain('expandedValues'); controller.destroy();
  });
});
