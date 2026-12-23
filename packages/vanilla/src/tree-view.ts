import { getDirection, observeFormReset, sameValue } from '@hawiyah/core';
import { checkTreeNodes, createCleanup, createTreeStatusReader, createTypeahead, getTreeCommand, getTreeFallback, getTreePress, getTreeRange, getTreeRows, getTreeSelection, getTreeTabStop, hasText, hasTreeStatus, isDisabled, isTreeBranch, isTreeRowAvailable, prepareAnnouncer, toggleTreeSelection, toggleWholeTree, warnInDevelopment } from '@hawiyah/core/internal';
import type { TreeItem, TreeRow } from '@hawiyah/core/internal';
import { emit, ensureId, eventElement, named, ownText, readOnly, remember, requireText, templated, text, buttonType, blocked, watchDisabled } from './dom.js';
import { bindSettings } from './provider.js';
import type { ValueController } from './value-controller.js';

export interface TreeViewNode { id: string; label: string }
export interface TreeViewOptions {
  /** Several nodes can be checked, and the value is a list: every checked node in the order of the tree, and after them the ids that are not in the list (data-hw-multiple="true"). */
  multiple?: boolean;
  /** With `multiple`, a branch is checked with the available nodes below it. Default true; data-hw-cascade="false" checks each node by itself. */
  cascade?: boolean;
  /** Else data-hw-value, else the items with aria-selected="true", or with aria-checked="true" in a tree with `multiple`. */
  value?: string | readonly string[]; expanded?: readonly string[]; onValueChange?: (value: string | string[]) => void; onExpandedChange?: (expanded: string[]) => void;
  /** The value is submitted with this name, one hidden field for each checked node (data-hw-name). */
  name?: string;
  /** Accessible name of a collapsed branch's toggle (data-hw-expand-label="… {label}"). Required when a toggle has no authored aria-label. */
  getExpandLabel?: string | ((node: TreeViewNode) => string);
  /** Accessible name of an expanded branch's toggle (data-hw-collapse-label="… {label}"). Required when a toggle has no authored aria-label. */
  getCollapseLabel?: string | ((node: TreeViewNode) => string);
  /** The text in place of the items while there are none (data-hw-empty-message). Required for such a tree. */
  emptyMessage?: string;
  /** The rows below a branch that loads and below one that could not be loaded (data-hw-loading-message, data-hw-error-message). Required with data-hw-has-children or data-hw-status on an item. */
  loadingMessage?: string;
  errorMessage?: string;
  /** What a press on the row of the error does (data-hw-retry-label). The row offers it with this text or with `onRetry`. */
  retryLabel?: string;
  /** The reader asks once more for the children of the item with this value. */
  onRetry?: (id: string) => void;
}
export interface TreeViewController extends ValueController<string | string[]> {
  readonly expanded: string[];
  /** Selects a row in view. With `multiple` it checks the row, or clears it. */
  select(value: string): void;
  toggle(value: string): void;
  /** Opens these branches and closes the others, such as those that `filterTree` returns during a search. */
  setExpanded(expanded: readonly string[]): void;
  /** Reads the list again, after the application has added, removed or marked items. */
  refresh(): void;
  /** Moves the focus to the row in the tab order, or to the shown row with this value. */
  focus(options?: FocusOptions): void; focus(value: string, options?: FocusOptions): void;
}
/** An item of the list. Its state is read from the markup each time. */
interface Item extends TreeItem { element: HTMLElement; level: number; below: Item[]; children?: Item[] | undefined }

const labelOf = (item: HTMLElement) => (item.querySelector(':scope > [data-hw-tree-label]')?.textContent ?? [...item.childNodes].filter(node => node.nodeType === 3).map(node => node.textContent).join('')).trim();
const childWith = (item: HTMLElement, attribute: string) => [...item.children].find(child => child.hasAttribute(attribute)) as HTMLElement | undefined;
const setState = (element: Element, name: string, value: unknown) => { if (value === undefined || value === null) element.removeAttribute(name); else element.setAttribute(name, String(value)); };
const isMarked = (item: HTMLElement, name: 'hwFiltered' | 'hwHasChildren') => item.dataset[name] !== undefined && item.dataset[name] !== 'false';
const createItem = (element: HTMLElement, level: number): Item => {
  const below: Item[] = [];
  return {
    element, level, below, id: element.dataset.hwValue!,
    get disabled() { return isDisabled(element); },
    get selectable() { return element.dataset.hwSelectable !== 'false'; },
    get hasChildren() { return isMarked(element, 'hwHasChildren'); },
    get status() { const status = element.dataset.hwStatus; return status === 'loading' || status === 'error' ? status : undefined; },
    // What a search has left out still counts for the box of the branch.
    get children() { return below.length ? below.filter(item => !isMarked(item.element, 'hwFiltered')) : undefined; },
    get allChildren() { return below; },
  };
};

export function createTreeView(root: HTMLElement, options: TreeViewOptions = {}): TreeViewController {
  const scope = createCleanup(), page = root.ownerDocument;
  bindSettings(scope, root, 'TreeView', () => render());
  const multiple = options.multiple ?? root.dataset.hwMultiple === 'true', cascade = options.cascade ?? root.dataset.hwCascade !== 'false', name = options.name ?? root.dataset.hwName;
  const expandLabel = templated(root, 'getExpandLabel', options.getExpandLabel, (node: TreeViewNode) => ({ label: node.label, id: node.id }));
  const collapseLabel = templated(root, 'getCollapseLabel', options.getCollapseLabel, (node: TreeViewNode) => ({ label: node.label, id: node.id }));

  /** Every item of the list, and those that no search leaves out, each with what stands below it. */
  let items: Item[] = [], nodes: Item[] = [];
  /** What the controller has added to the list: the rows of `data-hw-status` by their key, the boxes by their item. */
  const lines = new Map<string, HTMLElement>(), boxes = new Map<HTMLElement, HTMLElement>();
  const toggles = new Map<HTMLElement, { toggle: HTMLElement; authored: string | null }>();
  const known = new WeakSet<HTMLElement>();
  /** Prepares an item at the first sight. Returns the state that its markup brings. */
  const meet = ({ element, below, hasChildren, status }: Item): { open: boolean; chosen: boolean } => {
    known.add(element);
    remember(scope, element, ['tabindex', 'aria-selected', 'aria-checked', 'aria-expanded', 'aria-busy', 'aria-level', 'aria-posinset', 'aria-setsize', 'hidden', 'style']);
    const toggle = childWith(element, 'data-hw-tree-toggle');
    if (toggle) {
      remember(scope, toggle, ['tabindex', 'aria-label', 'hidden']); toggle.tabIndex = -1; buttonType(scope, toggle);
      const icon = [...toggle.children].find(child => child.classList.contains('hw-icon') && ['add-01', 'minus-sign'].includes(child.getAttribute('data-icon') ?? '')) as HTMLElement | undefined;
      // The stylesheet turns one arrow for both states. Markup from before 1.0 has a plus and a minus sign.
      if (icon) { remember(scope, icon, ['data-icon']); icon.setAttribute('data-icon', 'arrow-down-01'); }
      toggles.set(element, { toggle, authored: toggle.getAttribute('aria-label') });
    }
    // The item is named by its label alone, so the toggle's name is not part of it.
    const label = childWith(element, 'data-hw-tree-label');
    if (label && !named(element)) { remember(scope, element, ['aria-labelledby']); element.setAttribute('aria-labelledby', ensureId(scope, label, 'tree-label')); }
    // A toggle or an authored aria-expanded on an item with no child item after it usually means that a child lost its aria-level.
    if (!below.length && !hasChildren && !status && (toggle || element.hasAttribute('aria-expanded'))) warnInDevelopment('TreeView\u0000aria-level', `Hawiyah: TreeView item "${element.dataset.hwValue}" has a toggle or aria-expanded but no child item after it. Give each child item its aria-level; the toggle does nothing without one.`);
    return { open: element.getAttribute('aria-expanded') === 'true', chosen: element.getAttribute(multiple ? 'aria-checked' : 'aria-selected') === 'true' };
  };
  /** Reads the list. Returns the new items that are open, and those that are chosen, in their markup. */
  const read = () => {
    const elements = [...root.querySelectorAll<HTMLElement>('[role="treeitem"]:not(.hw-tree-status)')].filter(item => (item.parentElement!.closest('[data-hw="tree-view"]') ?? root) === root);
    const values = elements.map(item => item.dataset.hwValue ?? '');
    if (values.some(value => !value) || new Set(values).size !== values.length) throw new Error('Hawiyah: tree items require unique non-empty data-hw-value attributes.');
    // The tree is one flat list, as the framework adapters render it: a labelled tree item that contained its child items would show text that is not in its name (WCAG 2.5.3).
    if (elements.some(item => item.parentElement?.closest('[role="treeitem"]'))) throw new Error('Hawiyah: tree items are a flat list ordered parent first; give each item its aria-level instead of nesting it.');
    // Structure comes from the authored aria-level: the parent of an item is the nearest earlier item one level up.
    const path: Item[] = [], top: Item[] = [];
    items = elements.map(element => {
      const authored = Number(element.getAttribute('aria-level')), item = createItem(element, Math.min(Number.isInteger(authored) && authored > 0 ? authored : 1, path.length + 1));
      path.length = item.level - 1; (path.at(-1)?.below ?? top).push(item); path.push(item); return item;
    });
    nodes = top.filter(item => !isMarked(item.element, 'hwFiltered'));
    const fresh = items.filter(item => !known.has(item.element)).map(item => ({ id: item.id, ...meet(item) }));
    const place = (siblings: readonly Item[]) => siblings.forEach(({ element, level, children }, index) => {
      element.style.setProperty('--hw-tree-depth', String(level - 1)); setState(element, 'aria-level', level); setState(element, 'aria-posinset', index + 1); setState(element, 'aria-setsize', siblings.length); place(children ?? []);
    });
    place(nodes); if (hasTreeStatus(nodes)) prepareAnnouncer();
    return { open: fresh.filter(item => item.open).map(item => item.id), chosen: fresh.filter(item => item.chosen).map(item => item.id) };
  };

  remember(scope, root, ['role', 'aria-multiselectable']);
  const authored = read(), given = options.value ?? root.dataset.hwValue ?? authored.chosen;
  let expanded = [...new Set(options.expanded ?? authored.open)];
  /** What was chosen, as it was given or last reported. A tree without `multiple` holds one at most. */
  let held: readonly string[] = (typeof given === 'string' ? [given] : given).filter(Boolean).slice(0, multiple ? undefined : 1);
  const initial = held;
  let rows: TreeRow<Item>[] = [];
  let selection: ReturnType<typeof getTreeSelection> | undefined;
  const getValue = (): string | string[] => selection ? [...selection.value] : held[0] ?? '';
  const isChosen = (id: string) => selection ? selection.states.get(id) === true : id === held[0];
  const elementOf = (row: TreeRow<Item>) => row.status ? lines.get(row.key)! : row.node.element;
  const rowOf = (event: Event) => { const element = eventElement(event)?.closest<HTMLElement>('[role="treeitem"]'); return element ? rows.find(row => elementOf(row) === element) : undefined; };

  let empty: HTMLElement | undefined, fields: HTMLElement | undefined;
  scope.add(() => { for (const added of [...lines.values(), ...boxes.values(), empty, fields]) added?.remove(); });
  const add = (type: string, className: string) => { const element = page.createElement(type); if (className) element.className = className; return element; };
  const say = createTreeStatusReader();
  /** The row of `data-hw-status`. It is written again only when a text has changed, so that its ring keeps turning. */
  const drawLine = (row: TreeRow<Item>, message: string | undefined, retry: string | undefined) => {
    const line = lines.get(row.key) ?? add('li', 'hw-tree-item hw-tree-status');
    if (!lines.has(row.key)) {
      lines.set(row.key, line); line.setAttribute('role', 'treeitem');
      if (row.status === 'loading') { const ring = add('span', 'hw-spinner'); ring.setAttribute('aria-hidden', 'true'); line.append(ring); }
      line.append(add('span', 'hw-tree-label'));
    }
    const label = line.lastElementChild!;
    if (label.textContent !== [message, retry].filter(hasText).join(' ')) { label.textContent = message ?? ''; if (retry) { const action = add('span', 'hw-tree-retry'); action.textContent = retry; label.append(' ', action); } }
    line.style.setProperty('--hw-tree-depth', String(row.level - 1)); setState(line, 'aria-level', row.level); setState(line, 'aria-disabled', row.status === 'loading' || blocked(root) || undefined);
    return line;
  };
  const drawToggle = ({ element, id }: Item, branch: boolean, open: boolean) => {
    const found = toggles.get(element); if (!found) return;
    const { toggle, authored } = found; toggle.hidden = !branch; if (!branch) return;
    const input = open ? 'getCollapseLabel' : 'getExpandLabel', own = hasText(ownText<unknown>(root, input, options[input])), label = (open ? collapseLabel : expandLabel)({ id, label: labelOf(element) });
    // The name in the markup comes after the text of the tree and before the common text of `enhance`.
    const words = (own ? [label, authored] : [authored, label]).find(hasText);
    setState(toggle, 'aria-label', words); if (!words) requireText('TreeView', input, undefined);
  };
  /** The box of a tree with `multiple`, between the toggle and the label. The markup can bring it. */
  const drawBox = (element: HTMLElement, wanted: boolean) => {
    const box = boxes.get(element);
    if (!wanted) { box?.remove(); boxes.delete(element); }
    else if (!box && !element.querySelector(':scope > .hw-tree-checkbox')) {
      const added = add('span', 'hw-tree-checkbox'), toggle = toggles.get(element)?.toggle; added.setAttribute('aria-hidden', 'true');
      if (toggle) toggle.after(added); else element.prepend(added); boxes.set(element, added);
    }
  };
  const drawFields = () => {
    if (!name) return;
    if (!fields) { fields = add('li', ''); fields.hidden = true; }
    if (fields.parentNode !== root) root.append(fields);
    const values = selection ? selection.value : [held[0] ?? ''];
    if (!sameValue([...fields.children].map(input => (input as HTMLInputElement).value), values)) fields.replaceChildren(...values.map(value => { const input = page.createElement('input'); input.type = 'hidden'; input.name = name; input.value = value; return input; }));
    for (const input of fields.children) (input as HTMLInputElement).disabled = blocked(root);
  };

  /** The row in the tab order, and the row that has the focus, also when the application has just taken it out of the list. */
  let focused: string | undefined, inFocus: string | undefined;
  const render = () => {
    const before = rows, off = blocked(root), when = 'an item has data-hw-has-children or data-hw-status', ask = options.onRetry || hasText(ownText(root, 'retryLabel', options.retryLabel));
    const need = (input: 'loadingMessage' | 'errorMessage' | 'emptyMessage' | 'retryLabel', reason?: string) => { const found = text(root, input, options[input]); return requireText('TreeView', input, found, reason) ? found : undefined; };
    rows = getTreeRows(nodes, expanded); selection = multiple ? getTreeSelection(nodes, held, cascade) : undefined;
    const messages = hasTreeStatus(nodes) ? { loading: need('loadingMessage', when), error: need('errorMessage', when), retry: ask ? need('retryLabel', 'onRetry is given') : undefined } : undefined;
    if (focused !== undefined && !rows.some(row => row.key === focused)) focused = getTreeFallback(before, rows, focused) ?? focused;
    const stop = off ? undefined : getTreeTabStop(rows, focused, isChosen), shown = new Set(rows.map(row => row.key));

    setState(root, 'role', rows.length ? 'tree' : undefined); setState(root, 'aria-multiselectable', rows.length && multiple ? true : undefined);
    // The rows of a collapsed branch are hidden; the controller owns `hidden` on the items.
    for (const item of items) {
      const { element, id, status, selectable } = item, branch = isTreeBranch(item), open = branch && expanded.includes(id), state = selection?.states.get(id);
      element.hidden = !shown.has(id); element.tabIndex = id === stop ? 0 : -1;
      setState(element, 'aria-expanded', branch ? open : undefined); setState(element, 'aria-busy', open && status === 'loading' || undefined);
      setState(element, 'aria-selected', multiple || !selectable ? undefined : isChosen(id)); setState(element, 'aria-checked', state);
      drawToggle(item, branch, open); drawBox(element, state !== undefined);
    }
    for (const [key, line] of lines) if (!shown.has(key)) { line.remove(); lines.delete(key); }
    rows.forEach((row, index) => {
      if (!row.status) return;
      const line = drawLine(row, messages?.[row.status], row.status === 'error' ? messages?.retry : undefined), above = elementOf(rows[index - 1]!);
      line.tabIndex = row.key === stop ? 0 : -1; if (above.nextElementSibling !== line) above.after(line);
    });
    const message = rows.length ? undefined : need('emptyMessage', 'the list has no items');
    if (message) { empty ??= add('li', 'hw-tree-empty'); empty.textContent = message; if (empty.parentNode !== root) root.prepend(empty); } else empty?.remove();
    drawFields(); say(rows, status => messages?.[status]);

    // The row in focus can go while its children load, or in a search. The focus then goes to the branch that is still there.
    if (inFocus === undefined || off) return;
    inFocus = shown.has(inFocus) ? inFocus : getTreeFallback(before, rows, inFocus);
    const row = rows.find(row => row.key === inFocus), active = (root.getRootNode() as Document | ShadowRoot).activeElement;
    if (row && !elementOf(row).contains(active) && (!page.activeElement || page.activeElement === page.body || root.contains(active))) elementOf(row).focus();
  };

  const focusRow = (key: string, focusOptions?: FocusOptions) => {
    const row = rows.find(row => row.key === key); if (scope.destroyed || blocked(root) || !row || !isTreeRowAvailable(row)) return;
    focused = key; render(); elementOf(row).focus(focusOptions);
  };
  const focus = (row?: string | FocusOptions, focusOptions?: FocusOptions) => {
    if (typeof row === 'string') focusRow(row, focusOptions);
    else { const stop = getTreeTabStop(rows, focused, isChosen); if (stop !== undefined) focusRow(stop, row); }
  };
  /** The last row that a press changed: where a range starts. */
  let anchor: string | undefined;
  const change = (next: readonly string[]) => {
    if (blocked(root) || readOnly(root) || sameValue(next, held)) return;
    held = next; render(); emit<'TreeView'>(root, { value: getValue() }); options.onValueChange?.(getValue());
  };
  const toggleCheck = (id: string) => { anchor = id; change(toggleTreeSelection(nodes, held, id, cascade)); };
  const setExpanded = (next: readonly string[]) => {
    const values = [...new Set(next)]; if (scope.destroyed || sameValue(values, expanded)) return;
    expanded = values; render(); emit<'TreeView'>(root, { expanded: [...expanded] }); options.onExpandedChange?.([...expanded]);
  };
  const toggle = (id: string) => {
    const item = items.find(item => item.id === id); if (!item || !isTreeBranch(item) || blocked(root) || item.disabled) return;
    setExpanded(expanded.includes(id) ? expanded.filter(open => open !== id) : [...expanded, id]);
  };
  const press = (row: TreeRow<Item>) => {
    const action = getTreePress(row, multiple);
    if (action === 'select') change([row.key]);
    else if (action === 'check') toggleCheck(row.key);
    else if (action === 'toggle') toggle(row.key);
    // Without the text of the action the row only says what has happened.
    else if (action === 'retry' && elementOf(row).querySelector('.hw-tree-retry')) { emit<'TreeView'>(root, { retry: row.node.id }); options.onRetry?.(row.node.id); }
  };
  const select = (id: string) => {
    const row = rows.find(row => row.key === id); if (scope.destroyed || !row || !['select', 'check'].includes(getTreePress(row, multiple) ?? '')) return;
    if (!blocked(root) && !readOnly(root)) focused = id; press(row);
  };

  const typeahead = createTypeahead(); scope.add(() => typeahead.reset());
  scope.listen(root, 'focusin', event => { const row = rowOf(event); if (!row) return; inFocus = row.key; if (focused !== row.key && isTreeRowAvailable(row)) { focused = row.key; render(); } });
  scope.listen(root, 'focusout', event => {
    const { target: left, relatedTarget: next } = event as FocusEvent & { target: Element };
    if (next) { if (!root.contains(next as Node)) inFocus = undefined; return; }
    // Nothing takes the focus after a press beside the tree, but also when the row was removed or the window lost the focus.
    queueMicrotask(() => { if (left.isConnected && (left.getRootNode() as Document | ShadowRoot).activeElement !== left) inFocus = undefined; });
  });
  scope.listen(root, 'click', event => {
    const row = rowOf(event); if (!row || blocked(root) || !isTreeRowAvailable(row)) return;
    // The focus moves first: where the application moves it in its handler, that counts.
    focusRow(row.key);
    if (eventElement(event)!.closest('[data-hw-tree-toggle]')) { event.preventDefault(); toggle(row.key); } else press(row);
  });
  scope.listen(root, 'keydown', event => {
    const row = rowOf(event), key = event as KeyboardEvent; if (!row || blocked(root)) return;
    const command = getTreeCommand(key, { rows, index: rows.indexOf(row), direction: getDirection(root), multiple, typeahead, getText: row => row.status ? elementOf(row as TreeRow<Item>).textContent! : labelOf((row.node as Item).element) });
    if (!command) return;
    key.preventDefault();
    if (command.type === 'focus') focusRow(command.key);
    else if (command.type === 'extend') { focusRow(command.key); toggleCheck(command.key); }
    else if (command.type === 'toggle') toggle(row.key);
    else if (command.type === 'press') press(row);
    else if (command.type === 'range') { const range = getTreeRange(rows, anchor, row.key); anchor = row.key; change(checkTreeNodes(nodes, held, range, cascade)); }
    else if (command.type === 'all') change(toggleWholeTree(nodes, held, cascade));
  });
  const refresh = () => {
    if (scope.destroyed) return;
    const { open, chosen } = read();
    expanded = [...new Set([...expanded, ...open])];
    if (chosen.length) held = multiple ? [...new Set([...held, ...chosen])] : held.length ? held : chosen.slice(0, 1);
    render();
  };
  // After a native reset the tab stop returns to the chosen row; open branches stay as they are.
  const reset = observeFormReset(root, () => {
    if (scope.destroyed) return;
    const before = getValue(); held = initial; focused = undefined; render(); const value = getValue();
    if (!sameValue(before, value)) { emit<'TreeView'>(root, { value }); options.onValueChange?.(value); }
  });
  scope.add(() => reset.destroy());
  watchDisabled(scope, root, render); render();
  return { get value() { return getValue(); }, get expanded() { return [...expanded]; }, select, toggle, setExpanded, refresh, focus, destroy: () => scope.destroy() };
}
