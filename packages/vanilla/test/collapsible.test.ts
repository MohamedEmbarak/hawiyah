import { afterEach, expect, it, vi } from 'vitest';
import { collapsibleCases, collapsibleText, type CollapsibleProps } from '../../core/test/fixtures/collapsible.js';
import { createCollapsible, enhance, getController } from '../src/index.js';

afterEach(() => document.body.replaceChildren());
const write = ({ open, disabled }: CollapsibleProps = {}, attributes = '') => {
  document.body.innerHTML = `<details class="hw-collapsible"${open ? ' open' : ''} ${attributes}><summary class="hw-collapsible-trigger"${disabled ? ' aria-disabled="true"' : ''}>${collapsibleText.label}</summary><div class="hw-collapsible-content">${collapsibleText.content}</div></details>`;
  return document.querySelector('details')!;
};

collapsibleCases(async props => {
  const root = write(props), changes: boolean[] = [], controller = createCollapsible(root, { onOpenChange: open => changes.push(open) });
  // The attribute is read by an observer, which answers in a microtask.
  return { root, changes, act: async run => { run(); await Promise.resolve(); }, update: async ({ open, disabled }) => {
    if (open !== undefined) controller.setOpen(open); if (disabled !== undefined) root.querySelector('summary')!.toggleAttribute('aria-disabled', disabled); await Promise.resolve();
  } };
});

it('[collapsible-motion] createCollapsible holds and reports the state, also as an event, and puts the authored markup back', () => {
  const root = write({ open: true }), authored = root.outerHTML, heard = vi.fn(), details: unknown[] = []; root.addEventListener('hw:change', event => details.push((event as CustomEvent).detail));
  const controller = createCollapsible(root, { onOpenChange: heard }); expect(controller.open).toBe(true);
  controller.setOpen(false); controller.setOpen(false); expect(controller.open).toBe(false); expect(root.open).toBe(false); root.querySelector('summary')!.click(); expect(controller.open).toBe(true);
  expect(heard.mock.calls).toEqual([[false], [true]]); expect(details).toEqual([{ open: false }, { open: true }]);
  controller.destroy(); expect(root.outerHTML).toBe(authored); controller.setOpen(false); expect(root.open).toBe(true); expect(heard).toHaveBeenCalledTimes(2);
});

it('[collapsible-motion] enhance starts the hook, an id of the application stays, and markup without one content wrapper is refused', () => {
  const root = write({}, 'data-hw="collapsible"'); root.querySelector('div')!.id = 'requirements'; const release = enhance();
  expect(getController(root, 'collapsible')?.open).toBe(false); expect(root.querySelector('summary')!.getAttribute('aria-controls')).toBe('requirements'); release(); expect(root.querySelector('summary')!.hasAttribute('aria-controls')).toBe(false);
  root.insertAdjacentHTML('beforeend', '<p>More</p>'); expect(() => createCollapsible(root)).toThrow('exactly one content wrapper'); expect(root.querySelector('summary')!.hasAttribute('aria-expanded')).toBe(false);
});
