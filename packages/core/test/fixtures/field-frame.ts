// The rules of the frame around a control. They are the same for every control of the table in React, Vue and Angular: each
// adapter brings the functions that show a control, and a rule that is added here is tested for all of them.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { labelledControls, type LabelledControl } from './labelled-controls';

/** Props under the names of React. An adapter translates `id` and `readOnly` where its own names differ. */
export type Props = Readonly<Record<string, unknown>>;
export interface ShownControl {
  host: Element;
  /** Gives the control, and the Field around it, these props in place of the former ones. */
  show(props: Props, field?: Props): Promise<void>;
  /** Moves the focus, and waits until the page has answered. */
  focus(element: HTMLElement): Promise<void>;
}
export interface FrameAdapter {
  /** Shows a control alone, or inside a Field that has the props `field`. */
  show(control: LabelledControl, props: Props, field?: Props): Promise<ShownControl>;
  /** Shows a control inside something that says `state` to it, as the Field does. */
  showInside(control: LabelledControl, props: Props, state: Props): Promise<ShownControl>;
  /** Whether a `disabled` or `readOnly` that is false on the control wins over the Field. In Angular a state of either is enough. */
  ownFalseWins: boolean;
}

const nativeControl = 'input:not([type=hidden]), textarea, select';
/** What the frame speaks of: the fieldset of a group, else the native control. */
const controlOf = (host: Element, { group }: LabelledControl) => host.querySelector<HTMLElement>(group ? 'fieldset' : nativeControl)!;
const frameOf = (element: HTMLElement) => element.closest<HTMLElement>('fieldset, .hw-field')!;
const part = { label: ':scope > .hw-label', choice: ':scope > .hw-choice', legend: ':scope > legend', messages: ':scope > .hw-hint, :scope > .hw-error' };
const labelOf = (frame: Element, { group, choice }: LabelledControl) => frame.querySelector<HTMLLabelElement>(group ? part.legend : choice ? part.choice : part.label);
const messagesOf = (frame: Element) => [...frame.querySelectorAll(part.messages)];
/** The elements that an attribute with ids refers to. Each id stands for one element of the page. */
function referred(element: Element, attribute: string): Element[] {
  const ids = element.getAttribute(attribute)?.split(' ') ?? [];
  return ids.map(id => { const found = document.querySelectorAll(`[id="${id}"]`); expect(found, `one element for ${attribute} "${id}"`).toHaveLength(1); return found[0]!; });
}
const texts = (elements: readonly Element[]) => elements.map(element => element.textContent);
/** The descriptions without the one that a component adds itself, the instruction of a FileDropzone. */
const described = (element: Element) => referred(element, 'aria-describedby').filter(entry => !entry.matches('.hw-file-dropzone-instruction'));
/** The markup with the attributes by name and the generated ids in the order of their appearance: neither says anything about the control. */
function markup(host: Element): string {
  const seen: string[] = [], copy = host.cloneNode(true) as Element;
  for (const element of copy.querySelectorAll('*')) for (const name of element.getAttributeNames().sort()) { const value = element.getAttribute(name)!; element.removeAttribute(name); element.setAttribute(name, value); }
  return copy.innerHTML.replace(/_r_[0-9a-z]+_|\bv-\d+(?:-\d+)*|\bhw-[a-z-]+?-\d+\b/g, id => { if (!seen.includes(id)) seen.push(id); return `#${seen.indexOf(id) + 1}`; });
}
/** What a submission would say of the control. */
const validity = (host: Element) => [...host.querySelectorAll<HTMLInputElement>(`${nativeControl}, button`)].map(element => [element.validity.valid, element.validationMessage, element.required, element.getAttribute('aria-required')]);

export function describeFieldFrame(adapter: FrameAdapter, controls: readonly LabelledControl[] = labelledControls): void {
  describe.each(controls.map(control => [control.name, control] as const))('%s in the frame of a field', (_name, control) => {
    let reports: string[] = [];
    beforeEach(() => { reports = []; for (const level of ['warn', 'error'] as const) vi.spyOn(console, level).mockImplementation((...values: unknown[]) => { reports.push(values.map(String).join(' ')); }); });
    // Every case names its control, so nothing is missing in one.
    afterEach(() => { vi.restoreAllMocks(); expect(reports).toEqual([]); });

    it('[frame-parts] stands in one frame with its label, hint and error, which name and describe it', async () => {
      const { host } = await adapter.show(control, { id: 'own', label: 'Label', hint: 'Hint', error: 'Error', required: true });
      const element = controlOf(host, control), frame = frameOf(element), label = labelOf(frame, control)!;
      expect(label.textContent).toBe(control.choice ? 'Label' : 'Label *'); expect(texts(messagesOf(frame))).toEqual(['Hint', 'Error']);
      expect(label.compareDocumentPosition(messagesOf(frame)[0]!)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      const named = host.querySelector('#own')!; expect(control.group ? element.contains(named) : element === named && label.htmlFor === 'own').toBe(true);
      // The label names the control through `for`, the legend its group: no attribute repeats it, but for the role of radio buttons.
      const radios = control.group === 'radiogroup';
      expect(referred(element, 'aria-labelledby')).toEqual(radios ? [label] : []);
      if (control.group) expect([element.getAttribute('role'), element.getAttribute('aria-required')]).toEqual(radios ? ['radiogroup', 'true'] : [null, null]);
      expect(element.getAttribute('aria-invalid')).toBe('true');
      expect(described(element)).toEqual(messagesOf(frame)); expect(messagesOf(frame).map(entry => entry.id)).toEqual(['own-hint', 'own-error']);
    });

    it('[frame-focus] keeps its element and its focus while a hint and an error come and go', async () => {
      const { host, show, focus } = await adapter.show(control, { label: 'Label' });
      const element = controlOf(host, control), focused = control.group ? element.querySelector<HTMLElement>(`${nativeControl}, button`)! : element;
      await focus(focused); expect(document.activeElement).toBe(focused); expect(described(element)).toEqual([]);
      for (const messages of [{ hint: 'Hint' }, { hint: 'Hint', error: 'Error' }, { error: 'Error' }, {}, { error: 'Another error' }]) {
        await show({ label: 'Label', ...messages });
        expect(controlOf(host, control)).toBe(element); expect(document.activeElement).toBe(focused);
        expect(texts(messagesOf(frameOf(element)))).toEqual(Object.values(messages)); expect(described(element)).toEqual(messagesOf(frameOf(element)));
        expect(element.getAttribute('aria-invalid')).toBe('error' in messages ? 'true' : null);
      }
    });

    it('[frame-blank] draws no element for a text that is empty or only spaces', async () => {
      const { host } = await adapter.show(control, { 'aria-label': 'Name', label: '  ', hint: '', error: ' ' });
      const element = controlOf(host, control), frame = frameOf(element);
      expect(frame.querySelectorAll(`${control.group ? part.legend : part.label}, ${part.messages}`)).toHaveLength(0);
      expect(described(element)).toEqual([]); expect(element.getAttribute('aria-label')).toBe('Name'); expect(element.hasAttribute('aria-invalid')).toBe(false);
    });

    it('[frame-field] takes its id, its name and its description from the Field around it, and adds its own hint', async () => {
      const { host } = await adapter.show(control, { hint: 'Own hint' }, { id: 'field', label: 'Field label', hint: 'Field hint', error: 'Field error', required: true });
      const element = controlOf(host, control), named = host.querySelector('#field')!;
      expect(control.group ? element.contains(named) : element === named).toBe(true);
      expect(texts(referred(element, 'aria-labelledby'))).toEqual(['Field label *']); expect(texts(described(element))).toEqual(['Field hint', 'Field error', 'Own hint']);
      expect(element.getAttribute('aria-invalid')).toBe('true');
      const ids = [...host.querySelectorAll('[id]')].map(entry => entry.id); expect(new Set(ids).size).toBe(ids.length);
    });

    it('[frame-required] is required while the Field around it is, and its validity follows', async () => {
      const field = { id: 'field', label: 'Field label' }, own = await adapter.show(control, { label: 'Label', required: true }, field);
      const { host, show } = await adapter.show(control, { label: 'Label' }, field), before = validity(host);
      await show({ label: 'Label' }, { ...field, required: true }); expect(validity(host)).toEqual(validity(own.host));
      await show({ label: 'Label' }, field); expect(validity(host)).toEqual(before);
    });

    const states: [string, Props, Props][] = [['disabled', { disabled: true }, { disabled: false }]];
    if (control.readOnly !== false) states.push(['readOnly', { readOnly: true }, { readOnly: false }]);
    if (control.look) states.push(['size and variant', { size: 'sm', variant: 'filled' }, { size: 'lg', variant: 'outline' }]);
    it.each(states)('[frame-state] follows %s of the Field around it as it follows its own, which wins', async (name, state, other) => {
      const shown = async (own: Props, around: Props) => markup((await adapter.showInside(control, { label: 'Label', ...own }, { id: 'field', ...around })).host);
      const own = await shown(state, {}); expect(await shown({}, state)).toBe(own); expect(await shown({}, {})).not.toBe(own);
      expect(await shown(other, state)).toBe(name === 'size and variant' || adapter.ownFalseWins ? await shown(other, {}) : own);
    });
  });
}
