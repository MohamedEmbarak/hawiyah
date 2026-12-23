'use client';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { ComponentPropsWithRef, KeyboardEvent, ReactNode } from 'react';
import { getDirection } from '@hawiyah/core';
import type { IconName } from '@hawiyah/core';
import { checkTreeNodes, createTreeStatusReader, createTypeahead, getTreeCommand, getTreeFallback, getTreePress, getTreeRange, getTreeRows, getTreeSelection, getTreeTabStop, hasTreeStatus, isTreeRowAvailable, prepareAnnouncer, toggleTreeSelection, toggleWholeTree } from '@hawiyah/core/internal';
import type { TreeRow } from '@hawiyah/core/internal';
import { useFormReset } from './expanded-shared.js';
import { Icon } from './icon.js';
import { cssValue, cx, rootLabel, text, useControllable, useRootRef } from './shared.js';
import type { RootName } from './shared.js';

export interface TreeNode {
  id: string;
  /** Names the row. The first letters of its words find it, so elements in it keep the words. */
  label: ReactNode;
  disabled?: boolean;
  /** `false` for a node that only groups others: a press opens or closes it, and it is never the value. */
  selectable?: boolean;
  /** An icon before the label. */
  icon?: IconName;
  children?: readonly TreeNode[];
  /** There are children that are not loaded yet: the node opens, and `onExpandedChange` tells when to load them. */
  hasChildren?: boolean;
  /** The children load, or could not be loaded. A row below the open node says so. */
  status?: 'loading' | 'error';
  /** Every child, where a search has left only some of them in `children`. `filterTree` writes it. */
  allChildren?: readonly TreeNode[];
}
interface TreeViewBaseProps extends Omit<ComponentPropsWithRef<'ul'>, 'onChange' | 'defaultValue'> {
  items: readonly TreeNode[];
  /** The text in place of the nodes while there are none. */
  emptyMessage: string;
  expanded?: readonly string[];
  defaultExpanded?: readonly string[];
  onExpandedChange?: (expanded: string[]) => void;
  disabled?: boolean;
  /** Name of the form field that carries the value. With `multiple` there is one field for each checked node. */
  name?: string;
  /** Id of the form of that field, when the tree stands outside of it. */
  form?: string;
  /** Names of the button before a branch; in a string `{label}` is the text of the node. */
  getExpandLabel?: string | ((node: TreeNode) => string);
  getCollapseLabel?: string | ((node: TreeNode) => string);
  /** The rows below a branch that loads and below one that could not be loaded. Required with `hasChildren` or `status`. */
  loadingMessage?: string;
  errorMessage?: string;
  /** What a press on the row of the error does. Required with `onRetry`. */
  retryLabel?: string;
  /** The reader asks once more for the children of the node with this id. */
  onRetry?: (id: string) => void;
}
interface SingleTreeProps { multiple?: false; cascade?: undefined; value?: string; defaultValue?: string; onValueChange?: (value: string) => void }
/** With `cascade`, which is on, a branch is checked with the available nodes below it. The value has every checked node, in
 * the order of the tree, and after them the ids that are not in `items`. */
interface MultipleTreeProps { multiple: true; cascade?: boolean; value?: readonly string[]; defaultValue?: readonly string[]; onValueChange?: (value: string[]) => void }
/** Named by `label`, or by an aria-label / aria-labelledby prop. */
export type TreeViewProps = TreeViewBaseProps & RootName & (SingleTreeProps | MultipleTreeProps);

const asList = (value: string | readonly string[]): readonly string[] => typeof value === 'string' ? value ? [value] : [] : value;

export function TreeView(props: TreeViewProps) {
  const { items, label, emptyMessage, multiple = false, cascade = true, value, defaultValue, onValueChange: _onValueChange, expanded, defaultExpanded = [], onExpandedChange, disabled = false, name, form, getExpandLabel, getCollapseLabel, loadingMessage, errorMessage, retryLabel, onRetry, className, ref, ...native } = props;
  const initial = defaultValue ?? (multiple ? [] : '');
  const [held, setHeld] = useControllable<string | readonly string[]>(value, initial, next => { if (props.multiple) props.onValueChange?.([...next]); else props.onValueChange?.(next as string); });
  const [opened, setOpened] = useControllable<readonly string[]>(expanded, defaultExpanded, next => onExpandedChange?.([...next]));
  const selection = multiple ? getTreeSelection(items, asList(held), cascade) : undefined;
  const isChosen = (id: string) => selection ? selection.states.get(id) === true : id === held;

  const id = useId(), nodes = useRef(new Map<string, HTMLLIElement>()), typeahead = useRef(createTypeahead());
  useEffect(() => { const current = typeahead.current; return () => current.reset(); }, []);
  const rows = getTreeRows(items, opened), [focused, setFocused] = useState<string>();
  const tabStop = disabled ? undefined : getTreeTabStop(rows, focused, isChosen);
  const focus = (key: string, options?: FocusOptions) => { setFocused(key); nodes.current.get(key)?.focus(options); };
  const [root, assign] = useRootRef(ref, (_tree, options) => { if (tabStop !== undefined) nodes.current.get(tabStop)?.focus(options); });
  useFormReset(root, () => { setFocused(undefined); setHeld(initial); });
  // The row in focus can go while its children load or after a search. The focus then goes to the branch that is still there.
  const last = useRef<{ rows: readonly TreeRow<TreeNode>[]; focused?: string }>({ rows });
  useLayoutEffect(() => {
    const { rows: before, focused: lost } = last.current; last.current.rows = rows;
    if (lost === undefined || rows.some(row => row.key === lost)) return;
    last.current.focused = undefined;
    const branch = getTreeFallback(before, rows, lost); if (branch !== undefined && !disabled) focus(branch);
  });

  const toggleLabel = { expand: text('TreeView', 'getExpandLabel', getExpandLabel), collapse: text('TreeView', 'getCollapseLabel', getCollapseLabel) };
  const empty = text('TreeView', 'emptyMessage', emptyMessage), loads = hasTreeStatus(items), when = 'a node has hasChildren or status';
  const message = { loading: loads ? text('TreeView', 'loadingMessage', loadingMessage, when) : undefined, error: loads ? text('TreeView', 'errorMessage', errorMessage, when) : undefined };
  const retry = loads && onRetry ? text('TreeView', 'retryLabel', retryLabel, 'onRetry is given') : undefined;
  const [say] = useState(createTreeStatusReader);
  useEffect(() => { if (loads) prepareAnnouncer(); }, [loads]);
  useEffect(() => { say(rows, status => message[status]); });

  /** The last row that a press changed: where a range starts. */
  const anchor = useRef<string | undefined>(undefined);
  const check = (key: string, next: (checked: readonly string[]) => readonly string[]) => { anchor.current = key; setHeld(current => next(asList(current))); };
  const toggleCheck = (key: string) => check(key, checked => toggleTreeSelection(items, checked, key, cascade));
  const toggle = (key: string, open?: boolean) => setOpened(current => open ?? !current.includes(key) ? [...new Set([...current, key])] : current.filter(other => other !== key));
  const press = (row: TreeRow<TreeNode>) => {
    const action = getTreePress(row, multiple);
    if (action === 'select') setHeld(row.key);
    else if (action === 'check') toggleCheck(row.key);
    else if (action === 'toggle') toggle(row.key);
    else if (action === 'retry') onRetry?.(row.node.id);
  };
  const keyDown = (event: KeyboardEvent, row: TreeRow<TreeNode>, index: number) => {
    const words = ({ key }: TreeRow) => nodes.current.get(key)?.querySelector('.hw-tree-label')?.textContent ?? '';
    const command = disabled ? undefined : getTreeCommand(event.nativeEvent, { rows, index, direction: getDirection(event.currentTarget), multiple, typeahead: typeahead.current, getText: words });
    if (!command) return;
    event.preventDefault();
    if (command.type === 'focus') focus(command.key);
    else if (command.type === 'extend') { focus(command.key); toggleCheck(command.key); }
    else if (command.type === 'toggle') toggle(row.key, !row.open);
    else if (command.type === 'press') press(row);
    else if (command.type === 'range') { const range = getTreeRange(rows, anchor.current, row.key); check(row.key, checked => checkTreeNodes(items, checked, range, cascade)); }
    else if (command.type === 'all') setHeld(current => toggleWholeTree(items, asList(current), cascade));
  };

  // A list holds nothing but its rows, so the fields of the form stand in a row that nobody sees.
  const field = (value: string, key?: string) => <input key={key} type="hidden" name={name} form={form} value={value} disabled={disabled} />;
  // Without a checked node the disabled one still says which form resets the tree.
  const fields = name || form ? <li hidden>{selection ? <><input type="hidden" form={form} disabled />{selection.value.map(value => field(value, value))}</> : field(held as string)}</li> : null;
  const common = { ...native, ref: assign, className: cx('hw-tree-view', className), 'aria-label': rootLabel('TreeView', native, label) };
  if (!items.length) return <ul {...common}>{empty && <li className="hw-tree-empty">{empty}</li>}{fields}</ul>;
  return <ul {...common} role="tree" aria-multiselectable={multiple || undefined} aria-disabled={disabled || undefined}>{rows.map((row, index) => {
    const { key, node, level, branch, open, status } = row, { ref: depth, style } = cssValue('--hw-tree-depth', level - 1);
    const item = {
      style, role: 'treeitem', 'aria-level': level, tabIndex: tabStop === key ? 0 : -1,
      ref: (element: HTMLLIElement | null) => { depth(element); if (element) nodes.current.set(key, element); else nodes.current.delete(key); },
      onFocus: () => { setFocused(key); last.current.focused = key; }, onBlur: () => { last.current.focused = undefined; },
      onClick: () => { if (disabled || !isTreeRowAvailable(row)) return; focus(key); press(row); }, onKeyDown: (event: KeyboardEvent) => keyDown(event, row, index),
    };
    if (status) return <li key={key} {...item} className="hw-tree-item hw-tree-status" aria-disabled={disabled || status === 'loading' || undefined}>
      {status === 'loading' && <span className="hw-spinner" aria-hidden="true" />}
      <span className="hw-tree-label">{message[status]}{status === 'error' && retry && <> <span className="hw-tree-retry">{retry}</span></>}</span>
    </li>;
    const off = disabled || node.disabled, state = selection?.states.get(key), labelId = `${id}-${encodeURIComponent(key)}`;
    return <li key={key} {...item} className="hw-tree-item" aria-posinset={row.position} aria-setsize={row.count} aria-expanded={branch ? open : undefined} aria-busy={open && node.status === 'loading' || undefined} aria-selected={multiple || node.selectable === false ? undefined : held === key} aria-checked={state} aria-disabled={off || undefined} aria-labelledby={labelId}>
      {branch && <button type="button" className="hw-tree-toggle" tabIndex={-1} disabled={off} aria-label={(open ? toggleLabel.collapse : toggleLabel.expand)?.(node) || undefined} onClick={event => { event.stopPropagation(); focus(key); toggle(key); }}><Icon name="arrow-down-01" size="sm" /></button>}
      {state !== undefined && <span className="hw-tree-checkbox" aria-hidden="true" />}
      {node.icon && <Icon name={node.icon} size="sm" />}
      <span className="hw-tree-label" id={labelId}>{node.label}</span>
    </li>;
  })}{fields}</ul>;
}
