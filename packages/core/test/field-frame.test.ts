import { describe, expect, it } from 'vitest';
import { isDecorated, joinIds, reportViolation, resolveField, type ControlState, type FieldDecoration, type FieldFacts, type FieldState } from '../src/internal.js';

const field: FieldState = { id: 'field', labelId: 'field-label', describedBy: 'field-hint' };
/** A frame whose generated id is "made". */
const frame = (decoration: FieldDecoration = {}, own: ControlState = {}, facts: Partial<FieldFacts> = {}) => resolveField(decoration, own, { generated: 'made', ...facts });

describe('resolveField', () => {
  it('[frame-id] the id is that of the application, else that of the Field, else the generated one', () => {
    expect([frame({}, { id: 'own' }, { field }), frame({}, {}, { field }), frame()].map(({ id, givenId }) => [id, givenId])).toEqual([['own', 'own'], ['field', 'field'], ['made', undefined]]);
  });

  it('[frame-id] the parts take the id of the control, and inside a Field the generated one, so that no id is there twice', () => {
    const texts = { label: 'Label', hint: 'Hint', error: 'Error' };
    const ids = ({ parts: { labelId, hintId, errorId } }: ReturnType<typeof frame>) => [labelId, hintId, errorId];
    expect(ids(frame(texts, { id: 'own' }))).toEqual(['own-label', 'own-hint', 'own-error']);
    expect(ids(frame(texts, {}, { field }))).toEqual(['made-label', 'made-hint', 'made-error']);
    expect(ids(frame(texts, {}, { group: true }))).toEqual([undefined, 'made-hint', 'made-error']);
  });

  it('[frame-name] an own label needs no attribute, and the label of a Field names a control that has none', () => {
    const names = (label: string | undefined, own: ControlState = {}, facts?: Partial<FieldFacts>) => { const { labelledBy, labelId, named } = frame({ label }, own, facts); return [labelledBy, labelId, named]; };
    expect(names('Label')).toEqual([undefined, 'made-label', true]);
    expect(names('Label', {}, { field })).toEqual([undefined, 'made-label', true]);
    expect(names(undefined, {}, { field })).toEqual(['field-label', 'field-label', true]);
    // A legend names its group. It has no id, so a part beside it has nothing to refer to.
    expect(names('Label', {}, { group: true })).toEqual([undefined, undefined, true]);
  });

  it('[frame-radiogroup] a group of radio buttons has the role, and its legend names it by an id that a part beside it can refer to', () => {
    const names = (label: string | undefined, own: ControlState = {}, facts?: Partial<FieldFacts>) => { const { role, labelledBy, labelId, parts } = frame({ label }, own, { group: 'radiogroup', ...facts }); return [role, labelledBy, labelId, parts.labelId]; };
    expect(names('Label')).toEqual(['radiogroup', 'made-legend', 'made-legend', 'made-legend']);
    expect(names('Label', { id: 'own' })).toEqual(['radiogroup', 'own-legend', 'own-legend', 'own-legend']);
    expect(names('Label', { 'aria-labelledby': 'heading' })).toEqual(['radiogroup', 'heading', 'heading', 'made-legend']);
    expect(names('Label', { 'aria-label': 'Name' })).toEqual(['radiogroup', undefined, undefined, 'made-legend']);
    expect(names(undefined, {}, { field })).toEqual(['radiogroup', 'field-label', 'field-label', undefined]);
    expect([frame({ label: 'Label' }).role, frame({ label: 'Label' }, {}, { group: true }).role]).toEqual([undefined, undefined]);
  });

  it('[frame-name] the attributes of the application win, and only a control that nothing names is unnamed', () => {
    const names = (own: ControlState, label?: string) => { const { labelledBy, labelId, named } = frame({ label }, own, { field }); return [labelledBy, labelId, named]; };
    expect(names({ 'aria-label': 'Name' })).toEqual([undefined, undefined, true]);
    expect(names({ 'aria-label': 'Name' }, 'Label')).toEqual([undefined, undefined, true]);
    expect(names({ 'aria-labelledby': 'heading' }, 'Label')).toEqual(['heading', 'heading', true]);
    expect(frame().named).toBe(false); expect(frame({ label: '  ' }, { 'aria-label': ' ', 'aria-labelledby': '' }).named).toBe(false);
    expect(frame({}, {}, { field: { id: 'field' } }).named).toBe(false);
  });

  it('[frame-described] the descriptions of the application come first, then the Field, a part of the component, the hint and the error', () => {
    const texts = { hint: 'Hint', error: 'Error' }, own = { 'aria-describedby': 'outside  field-hint' };
    expect(frame(texts, own, { field, part: 'value' }).describedBy).toBe('outside field-hint field-value made-hint made-error');
    expect(frame(texts).describedBy).toBe('made-hint made-error'); expect(frame({}, {}, { part: false }).describedBy).toBeUndefined();
  });

  it('[frame-blank] a text that is empty, only spaces or a Boolean is no part', () => {
    for (const nothing of ['', '  ', undefined, null, false, true]) {
      const { parts, describedBy, named } = resolveField<unknown>({ label: nothing, hint: nothing, error: nothing }, {}, { generated: 'made' });
      expect([parts.label, parts.hint, parts.error, describedBy, named]).toEqual([undefined, undefined, undefined, undefined, false]);
    }
    const node = { type: 'strong' }; expect(resolveField<unknown>({ label: 0, hint: node }, {}, { generated: 'made' }).parts).toMatchObject({ label: 0, hint: node });
  });

  it('[frame-invalid] an error, an invalid Field and a failed submission win over aria-invalid of the application', () => {
    const invalid = (error?: unknown, own?: ControlState, facts?: Partial<FieldFacts>) => frame({ error: error as string }, own, facts).invalid;
    const off = { 'aria-invalid': false };
    expect([invalid('Error', off), invalid(true, off), invalid(undefined, off, { failed: true }), invalid(undefined, off, { field: { ...field, invalid: true } })]).toEqual([true, true, true, true]);
    expect([invalid('', off), invalid('', { 'aria-invalid': 'grammar' }), invalid()]).toEqual([false, 'grammar', undefined]);
  });

  it('[frame-invalid] a disabled control is not validated: only the application says that it is invalid', () => {
    for (const facts of [{ failed: true }, { failed: true, field: { ...field, disabled: true } }]) expect(frame({}, 'field' in facts ? {} : { disabled: true }, facts).invalid).toBeUndefined();
    expect(frame({ error: 'Error' }, { disabled: true }).invalid).toBe(true); expect(frame({}, { disabled: true, 'aria-invalid': true }).invalid).toBe(true);
  });

  it('[frame-state] each state is the own one, else that of the Field, else the default', () => {
    const around: FieldState = { ...field, required: true, disabled: true, readOnly: true, size: 'sm', variant: 'filled' };
    const state = ({ required, disabled, readOnly, size, variant }: ReturnType<typeof frame>) => [required, disabled, readOnly, size, variant];
    expect(state(frame())).toEqual([undefined, undefined, undefined, 'md', 'outline']);
    expect(state(frame({}, {}, { field: around }))).toEqual([true, true, true, 'sm', 'filled']);
    expect(state(frame({ required: false }, { disabled: false, readOnly: false, size: 'lg', variant: 'outline' }, { field: around }))).toEqual([false, false, false, 'lg', 'outline']);
  });
});

describe('reportViolation', () => {
  it('[frame-violation] the message of the component is an alert in the place of the error, and the error of the application wins', () => {
    const own = reportViolation(frame({ hint: 'Hint' }), 'Enter a date.');
    expect([own.invalid, own.describedBy, own.parts.error, own.parts.errorRole]).toEqual([true, 'made-hint made-error', 'Enter a date.', 'alert']);
    const given = reportViolation(frame({ error: 'Error' }), 'Enter a date.');
    expect([given.invalid, given.describedBy, given.parts.error, given.parts.errorRole]).toEqual([true, 'made-error', 'Error', undefined]);
  });

  it('[frame-violation] marks the control without a message, leaves a group unmarked on request, and says nothing of a disabled one', () => {
    expect(reportViolation(frame()).invalid).toBe(true); expect(reportViolation(frame(), ' ').parts.error).toBeUndefined();
    const group = reportViolation(frame({}, {}, { group: true }), 'Enter a date.', false); expect([group.invalid, group.parts.error, group.describedBy]).toEqual([undefined, 'Enter a date.', 'made-error']);
    const disabled = frame({}, { disabled: true }); expect(reportViolation(disabled, 'Enter a date.')).toBe(disabled);
  });
});

it('[frame-bare] a control has its frame as soon as the application writes a text around it, an empty one included', () => {
  for (const inField of [false, true]) {
    expect([{ label: 'Label' }, { label: '' }, { hint: undefined }, { error: undefined }, { label: undefined, error: '' }].map(given => isDecorated(given, inField))).toEqual([true, true, true, true, true]);
    expect([{}, { required: true }].map(given => isDecorated(given, inField))).toEqual([false, false]);
  }
  // A label can arrive later, such as a text that is still loading. Inside a Field it says that the Field names the control.
  expect([false, true].map(inField => isDecorated({ label: undefined }, inField))).toEqual([true, false]);
});

it('[frame-ids] joinIds keeps the order, writes an id once and gives nothing for an empty list', () => {
  expect(joinIds('a b', undefined, false, ' c ', 'a')).toBe('a b c'); expect(joinIds('', null, undefined)).toBeUndefined();
});
