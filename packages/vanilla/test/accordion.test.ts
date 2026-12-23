import { afterEach, expect, it, vi } from 'vitest';
import { createAccordion } from '../src/accordion.js';
import { accordionCases, accordionItems, type AccordionProps } from '../../core/test/fixtures/accordion.js';

afterEach(() => document.body.replaceChildren());
it('[EXPANDED-02] [EXPANDED-03] enhances native details; opening an item of a named group reports once, with the one open item, and cleans up', () => {
  const root = document.createElement('div');
  root.innerHTML = '<details class="hw-accordion-item" name="test" data-hw-value="a" open><summary>A</summary><div>First</div></details><details class="hw-accordion-item" name="test" data-hw-value="b"><summary>B</summary><div>Second</div></details>';
  document.body.append(root);
  const change = vi.fn(); const controller = createAccordion(root, { onExpandedChange: change }); const details: unknown[] = []; root.addEventListener('hw:change', event => details.push((event as CustomEvent).detail));
  expect(controller.expanded).toEqual(['a']);
  root.querySelectorAll('summary')[1]!.click();
  expect([...root.querySelectorAll('details')].map(item => item.open)).toEqual([false, true]);
  expect(change.mock.calls).toEqual([[['b']]]); expect(details).toEqual([{ expanded: ['b'] }]); expect(controller.expanded).toEqual(['b']);
  root.querySelectorAll('details').forEach(item => item.dispatchEvent(new Event('toggle')));
  expect(change).toHaveBeenCalledTimes(1);
  root.querySelectorAll('summary')[1]!.click(); expect(change).toHaveBeenLastCalledWith([]); change.mockClear();
  controller.destroy();
  expect([...root.querySelectorAll('details')].map(item => item.getAttribute('name'))).toEqual(['test', 'test']);
  controller.setExpanded(['b']); expect(change).not.toHaveBeenCalled();
});

it('[EXPANDED-01] [EXPANDED-04] items open independently in one expanded state; setExpanded notifies like an interaction, once and only for a change', () => {
  const root = document.createElement('div');
  root.innerHTML = '<details class="hw-accordion-item" data-hw-value="a"><summary>A</summary><div>First</div></details><details class="hw-accordion-item"><summary>B</summary><div>Second</div></details>';
  document.body.append(root); const change = vi.fn(); const controller = createAccordion(root, { onExpandedChange: change });
  root.querySelectorAll('summary')[1]!.click(); root.querySelectorAll('summary')[0]!.click();
  expect(change.mock.calls).toEqual([[['1']], [['1', 'a']]]); expect([...root.querySelectorAll('details')].map(item => item.open)).toEqual([true, true]);
  change.mockClear(); controller.setExpanded(['a', 'unknown']); expect(change.mock.calls).toEqual([[['a']]]); expect([...root.querySelectorAll('details')].map(item => item.open)).toEqual([true, false]);
  controller.setExpanded(['a']); expect(change).toHaveBeenCalledTimes(1); controller.destroy();
});

it('[EXPANDED-06] [EXPANDED-08] each change builds on the last one, and the items show the values that the application keeps', () => {
  const root = document.createElement('div');
  root.innerHTML = ['a', 'b', 'c'].map(value => `<details class="hw-accordion-item" data-hw-value="${value}"${value === 'a' ? ' open' : ''}><summary>${value}</summary><div>${value}</div></details>`).join('');
  document.body.append(root); const change = vi.fn(); const state = () => [...root.querySelectorAll('details')].map(item => item.open); const click = (index: number) => root.querySelectorAll('summary')[index]!.click(); let kept = ['a'];
  const controller = createAccordion(root, { onExpandedChange: next => { change(next); if (next.length === 1 || next.length === 2) kept = next; else controller.setExpanded(kept); } });
  click(1); expect(state()).toEqual([true, true, false]); change.mockClear(); click(2); expect(change.mock.calls).toEqual([[['a', 'b', 'c']], [['a', 'b']]]); expect(state()).toEqual([true, true, false]); expect(controller.expanded).toEqual(['a', 'b']);
  click(0); click(1); expect(state()).toEqual([false, true, false]); expect(controller.expanded).toEqual(['b']); controller.destroy();
});

it('[EXPANDED-05] a details element the browser opens itself, as find-in-page does, is reported', () => {
  const root = document.createElement('div');
  root.innerHTML = '<details class="hw-accordion-item" data-hw-value="a"><summary>A</summary><div>First</div></details>';
  document.body.append(root); const change = vi.fn(); const controller = createAccordion(root, { onExpandedChange: change });
  const item = root.querySelector('details')!; item.open = true; item.dispatchEvent(new Event('toggle'));
  expect(change.mock.calls).toEqual([[['a']]]); expect(item.open).toBe(true); expect(controller.expanded).toEqual(['a']); controller.destroy();
});

it('rejects multiple content wrappers so no closing sibling remains keyboard reachable', () => {
  const root = document.createElement('div');
  root.innerHTML = '<details class="hw-accordion-item"><summary>A</summary><div>First</div><button>Outside</button></details>';
  expect(() => createAccordion(root)).toThrow('exactly one content wrapper');
  expect(root.querySelector('summary')!.hasAttribute('aria-expanded')).toBe(false);
});

accordionCases(async ({ items = accordionItems, exclusive, expanded, ...props }) => {
  const root = document.createElement('div'); root.className = 'hw-accordion'; document.body.append(root);
  root.innerHTML = items.map(item => `<details class="hw-accordion-item" data-hw-value="${item.value}"${exclusive ? ' name="group"' : ''}${expanded?.includes(item.value) || item.open ? ' open' : ''}><summary class="hw-accordion-trigger">${item.title}</summary><div class="hw-accordion-content">${item.content}</div></details>`).join('');
  const write = ({ disabled }: AccordionProps) => root.querySelectorAll('summary').forEach((title, index) => { if (disabled || items[index]!.disabled) title.setAttribute('aria-disabled', 'true'); else title.removeAttribute('aria-disabled'); });
  write(props); const changes: string[][] = [], controller = createAccordion(root, { onExpandedChange: next => { changes.push(next); } });
  // The attributes are read by an observer, which answers in a microtask.
  return { root, changes, act: async run => { run(); await Promise.resolve(); }, update: async next => { if (next.expanded) controller.setExpanded(next.expanded); write({ ...props, ...next }); await Promise.resolve(); } };
});
