// @vitest-environment jsdom
// The vanilla side of the structure the four adapters share: the headings that a controller creates and the first focus of
// a dialog. The markup of the application holds every other heading, item and region.
import { afterEach, beforeAll, expect, it } from 'vitest';
import { focusPath, stubNativeDialog } from '../../../tests/helpers/native-dialog';
import { createCalendar, createDatePicker, createDialog, createDrawer, createStepper, enhance, type CalendarOptions, type DatePickerOptions } from '../src/index.js';

beforeAll(stubNativeDialog);
afterEach(() => { document.body.replaceChildren(); });
function mount(markup: string): HTMLElement { document.body.innerHTML = markup; return document.body.firstElementChild as HTMLElement; }
const outline = (root: Element) => Array.from(root.querySelectorAll('h1, h2, h3, h4, h5, h6'), heading => `${heading.localName} ${heading.textContent}`);
const texts = 'aria-label="Date" data-hw-previous-label="Previous" data-hw-next-label="Next" data-hw-supported-range-label="Range"';
const picker = (attributes = '') => `<div data-hw="date-picker" class="hw-date-picker" data-hw-locale="en-GB" data-hw-previous-label="Previous" data-hw-next-label="Next" data-hw-calendar-system-label="Calendar" data-hw-gregorian-label="Gregorian" data-hw-hijri-label="Hijri" data-hw-supported-range-label="Range" data-hw-invalid-message="Not a date" data-hw-unsupported-message="Not shown" ${attributes}><input data-hw-date-input id="date" value="2026-10-20"><button type="button" data-hw-date-trigger>Open</button>
  <dialog data-hw-date-dialog aria-labelledby="date-title"><h2 id="date-title">Choose a date</h2><div data-hw-date-calendar></div></dialog></div>`;

it('[HEADING-03] Calendar: the month is an h3 by default and takes headingLevel or data-hw-heading-level, 1 to 6', () => {
  for (const [level, tag] of [[undefined, 'h3'], [1, 'h1'], [2, 'h2'], [5, 'h5'], [6, 'h6'], [9, 'h6'], [0, 'h1'], [Number.NaN, 'h3']] as const) {
    const root = mount(`<div ${texts} data-hw-value="2026-10-20"></div>`); const controller = createCalendar(root, { locale: 'en-GB', headingLevel: level as CalendarOptions['headingLevel'] });
    expect(outline(root), String(level)).toEqual([`${tag} October 2026`]); controller.setMonth('2026-11-01'); expect(outline(root)).toEqual([`${tag} November 2026`]); controller.destroy();
  }
  for (const [attribute, option, tag] of [['4', undefined, 'h4'], ['4', 2, 'h2'], ['no level', undefined, 'h3']] as const) {
    const root = mount(`<div ${texts} data-hw-value="2026-10-20" data-hw-heading-level="${attribute}"></div>`); const controller = createCalendar(root, { locale: 'en-GB', headingLevel: option });
    expect(outline(root)).toEqual([`${tag} October 2026`]); controller.destroy();
  }
});

it('[HEADING-03] DatePicker: headingLevel is the level of the authored dialog title, and the month is one below it', () => {
  for (const [attributes, level, tag] of [['', undefined, 'h3'], ['', 4, 'h5'], ['', 6, 'h6'], ['data-hw-heading-level="3"', undefined, 'h4']] as const) {
    const root = mount(picker(attributes)); const controller = createDatePicker(root, { headingLevel: level as DatePickerOptions['headingLevel'] });
    expect(outline(root)).toEqual(['h2 Choose a date', `${tag} October 2026`]); controller.destroy(); expect(outline(root)).toEqual(['h2 Choose a date']);
  }
  const root = mount(picker('data-hw-heading-level="5"')); const stop = enhance(document.body); expect(outline(root)[1]).toBe('h6 October 2026'); stop();
});

for (const create of [createDialog, createDrawer]) {
  const markup = (field: string) => `<main><button type="button" id="open">Open</button><dialog class="hw-dialog" aria-labelledby="title"><header class="hw-dialog-header"><h2 id="title">Edit</h2><button type="button" id="close" data-hw-dialog-close>Close</button></header><div class="hw-dialog-body"><input id="name">${field}</div></dialog></main>`;
  const at = () => document.activeElement?.id;
  it(`[INITIAL-FOCUS-01] ${create.name}: the control of the content with autofocus takes focus on every opening, without a visit to the close button`, async () => {
    const root = mount(markup('<input id="email" autofocus>')); const controller = create(root.querySelector('dialog')!); const opener = root.querySelector<HTMLElement>('#open')!;
    for (let turn = 0; turn < 2; turn++) { opener.focus(); expect((await focusPath(() => controller.show())).map(element => element.id)).toEqual(['email']); controller.close(); expect(at()).toBe('open'); }
    controller.destroy();
  });
  it(`[INITIAL-FOCUS-03] ${create.name}: without a request the browser takes the first control, and closing returns focus to the opener`, () => {
    const root = mount(markup('')); const controller = create(root.querySelector('dialog')!); root.querySelector<HTMLElement>('#open')!.focus();
    controller.show(); expect(at()).toBe('close'); controller.close(); expect(at()).toBe('open'); controller.destroy();
  });
}

it('[LEGACY-01] Stepper: only current marks the running step in the markup', () => {
  const texts = { label: 'Progress', completeLabel: 'Complete', upcomingLabel: 'Upcoming' };
  for (const [state, index] of [['current', 1], ['active', -1]] as const) {
    const list = mount(`<ol class="hw-stepper"><li class="hw-step">One</li><li class="hw-step" data-state="${state}">Two</li></ol>`) as HTMLOListElement; const controller = createStepper(list, texts);
    expect(controller.activeIndex, state).toBe(index); controller.destroy();
  }
});
