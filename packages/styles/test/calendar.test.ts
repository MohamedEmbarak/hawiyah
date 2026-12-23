import { afterEach, describe, expect, it } from 'vitest';
import { cascade, sheet } from './cascade';
import { palette } from './look';

const palettes = [palette('dga', 'light'), palette('dga', 'dark'), palette('hawiyah', 'light'), palette('hawiyah', 'dark')];
const css = sheet('calendar.css');
const cells = (days: readonly (readonly [cell: string, day?: string, content?: string])[], grid = '', root = '') => {
  document.body.innerHTML = `<section class="hw-calendar" ${root}><div class="hw-calendar-months" role="application"><div class="hw-calendar-month"><table class="hw-calendar-grid" role="grid" ${grid}><tr>${days.map(([cell, day = '', content = '1']) => `<td role="gridcell" ${cell}><button type="button" class="hw-calendar-day" ${day}>${content}</button></td>`).join('')}</tr></table></div></div></section>`;
  return [...document.querySelectorAll<HTMLButtonElement>('button')];
};
const one = (cell = '', day = '', grid = '', content = '1') => cells([['', ''], [cell, day, content], ['', '']], grid)[1]!;
const chosen = 'aria-selected="true"', today = 'aria-current="date"', outside = 'data-outside="true"', refused = 'aria-disabled="true"', readonly = 'aria-readonly="true"';
/** The three states of the pointer: none, over the day, pressed. */
const pointer = ['', 'data-is="hover"', 'data-is="hover active"'];
afterEach(() => { document.body.innerHTML = ''; });

it('[CALENDAR-13] a day is as large as its cell, 44px high, and its circle has a diameter of 40px and a radius that an application may set', () => {
  const day = one(), own = (selector: string, property: string) => new RegExp(`(?:^|\\n)${selector.replace(/[.*+?^$()[\]{}|\\]/g, '\\$&')} \\{[^}]*\\b${property}: ([^;]+);`).exec(css)?.[1];
  expect([cascade(css, day, 'inline-size'), cascade(css, day, 'min-block-size')]).toEqual(['100%', '2.75rem']);
  expect([own('.hw-calendar-day::before', 'inline-size'), own('.hw-calendar-day::before', 'aspect-ratio')]).toEqual(['min(100%, 2.5rem)', '1']);
  expect(own('.hw-calendar-day::before', 'border-radius')).toBe('var(--hw-calendar-day-radius, var(--hw-radius-full))'); expect(palettes[0]!.style(day, 'border-radius', '::before')).toBe(palettes[0]!.token('radius-full'));
  // Two circles in neighbouring rows leave room for the ring of the focus: 4px and the gap of the rows.
  expect(cascade(css, document.querySelector('table')!, 'border-spacing')).toBe('0 0.125rem');
});

describe.each(palettes.map(look => [look.name, look] as const))('%s', (_, look) => {
  const color = (name: string) => look.token(`color-${name}`), dark = look.name.endsWith('dark'), dga = look.name.startsWith('dga');
  const circle = (day: Element) => look.style(day, 'background-color', '::before') || 'transparent';
  const edge = (day: Element) => look.style(day, 'border-color', '::before');
  const text = (day: Element) => look.style(day, 'color');
  const cursor = (day: Element) => look.style(day, 'cursor');

  it('[CALENDAR-13] today is a circle around the number, the chosen day a filled one, and today that is chosen shows both', () => {
    expect([circle(one()), edge(one()), text(one()), look.style(one(), 'font-weight')]).toEqual(['transparent', '', color('text'), '']);
    const now = one('', today); expect([circle(now), edge(now), text(now), look.style(now, 'font-weight')]).toEqual(['transparent', color('primary-text'), color('text'), look.token('weight-semibold')]);
    expect(look.ratio(edge(now))).toBeGreaterThanOrEqual(3);
    const picked = one(chosen); expect([circle(picked), text(picked), look.style(picked, 'font-weight'), look.style(picked, 'box-shadow', '::before')]).toEqual([color('primary'), color('on-primary'), look.token('weight-semibold'), '']);
    const both = one(chosen, today); expect([circle(both), text(both), look.style(both, 'box-shadow', '::before')]).toEqual([color('primary'), color('on-primary'), `inset 0 0 0 1px ${color('on-primary')}`]);
    expect(look.ratio(color('on-primary'), circle(both))).toBeGreaterThanOrEqual(3);
  });

  it('[CALENDAR-13] the pointer fills the circle, and the number is read in every state', () => {
    const fills = (cell: string, day = '') => pointer.map(state => circle(one(cell, `${day} ${state}`)));
    expect(fills('')).toEqual(['transparent', color('surface-hover'), color('action-outline-active')]); expect(fills('', outside)).toEqual(fills('')); expect(fills('', today)).toEqual(fills(''));
    expect(fills(chosen)).toEqual([color('primary'), color('primary-hover'), color('primary-active')]);
    for (const [cell, day] of [['', ''], ['', today], ['', outside], [chosen, ''], [chosen, today], [chosen, outside], ['aria-selected="true" data-range="end"', outside], ['aria-selected="true" data-range="middle"', ''], ['aria-selected="true" data-range="middle"', outside], ['aria-selected="true" data-range="start"', '']] as const)
      for (const state of pointer) { const button = one(cell, `${day} ${state}`), band = look.style(button, 'background-color', '::after'), fill = circle(button); expect(look.ratio(text(button), fill === 'transparent' && band ? band : fill), `${cell} ${day} ${state}`).toBeGreaterThanOrEqual(4.5); }
  });

  it('[CALENDAR-13] a day of another month is quieter than a day of the month, also in the dark palette', () => {
    const quiet = text(one('', outside)); expect(quiet).not.toBe(color('text'));
    expect(look.ratio(quiet)).toBeGreaterThanOrEqual(4.5); expect(look.ratio(color('text')) / look.ratio(quiet)).toBeGreaterThan(1.5);
    if (dga) expect(quiet).toBe(color(dark ? 'border-strong' : 'text-subtle'));
  });

  it('[CALENDAR-13] the ring of the focus goes around the circle, 2px away from it, and is seen on the calendar', () => {
    for (const cell of ['', chosen, 'data-range="middle"']) {
      const day = one(cell, 'data-is="focus-visible focus"'); expect(look.style(day, 'outline-style')).toBe('none');
      expect(['outline-style', 'outline-width', 'outline-offset'].map(property => look.style(day, property, '::before')), cell).toEqual(['solid', '2px', '2px']);
      expect(look.ratio(look.style(day, 'outline-color', '::before'))).toBeGreaterThanOrEqual(3);
    }
  });

  it('[CALENDAR-14] an unavailable day is struck through and readable, a day outside the limits is only quiet, and neither answers the pointer', () => {
    const free = one('', refused); expect([look.style(free, 'text-decoration'), cursor(free)]).toEqual(['line-through', 'not-allowed']); expect(look.ratio(text(free))).toBeGreaterThanOrEqual(4.5); expect(text(free)).not.toBe(color('text'));
    if (dga) expect(text(free)).toBe(color('border-strong'));
    const beyond = one('', 'disabled'); expect([text(beyond), look.style(beyond, 'text-decoration'), look.style(beyond, 'opacity'), cursor(beyond)]).toEqual([color('on-disabled'), '', '', 'not-allowed']);
    for (const day of [refused, 'disabled']) for (const cell of ['', chosen]) expect(new Set(pointer.map(state => circle(one(cell, `${day} ${state}`)))).size, `${cell} ${day}`).toBe(1);
    // With own content the line goes through the number alone.
    const own = one('', `${refused} data-content`, '', '<span class="hw-calendar-day-number">1</span><span class="hw-calendar-day-content">9</span>');
    expect([own, own.children[0]!, own.children[1]!].map(part => look.style(part, 'text-decoration'))).toEqual(['', 'line-through', '']);
  });

  it('[CALENDAR-13] the chosen day of a read-only and of an unavailable calendar keeps a circle that tells the two apart', () => {
    const locked = one(chosen, '', readonly), off = one(chosen, 'disabled'), refusedOne = one(chosen, refused);
    expect([circle(locked), edge(locked), text(locked), cursor(locked)]).toEqual([color('surface-hover'), color('border-strong'), color('text'), 'default']);
    expect([circle(refusedOne), edge(refusedOne), text(refusedOne)]).toEqual([color('surface-hover'), color('border-strong'), color('text')]);
    expect([circle(off), text(off)]).toEqual([color('disabled'), color('on-disabled')]);
    expect(pointer.map(state => circle(one('', state, readonly)))).toEqual(['transparent', 'transparent', 'transparent']); expect(cursor(one('', '', readonly))).toBe('default');
  });

  it('[RANGE-CALENDAR-02] the ends of a range are filled circles, and the band between them has lines that are seen', () => {
    const [, start, middle, end] = cells([[''], ['aria-selected="true" data-range="start"'], ['aria-selected="true" data-range="middle"'], ['aria-selected="true" data-range="end"'], ['']]);
    expect([start, end].map(day => [circle(day!), text(day!)])).toEqual([[color('primary'), color('on-primary')], [color('primary'), color('on-primary')]]);
    expect([circle(middle!), text(middle!)]).toEqual(['transparent', color('text')]);
    for (const day of [start, middle, end]) { expect(look.style(day!, 'background-color', '::after')).toBe(color('primary-subtle')); expect(look.style(day!, 'border-block-width', '::after')).toBe('1px'); expect(look.ratio(look.style(day!, 'border-color', '::after') || color('primary-text'))).toBeGreaterThanOrEqual(3); }
    // The band ends round at both ends and at the edges of the rows, which it reaches from the first day to the last.
    const round = (day: Element) => ['border-start-start-radius', 'border-end-end-radius'].map(property => !!look.style(day, property, '::after'));
    expect([start, middle, end].map(day => round(day!))).toEqual([[true, false], [false, false], [false, true]]);
    const row = cells(Array.from({ length: 7 }, () => ['aria-selected="true" data-range="middle"'] as const)); expect(row.map(round)).toEqual([[true, false], ...Array.from({ length: 5 }, () => [false, false]), [false, true]]);
    expect(round(one('aria-selected="true" data-range="single"'))).toEqual([false, false]); expect(look.style(one('aria-selected="true" data-range="single"'), 'content', '::after')).toBe('');
    // While the last day is asked for, the lines are dashed and nothing is filled.
    const [asked] = cells([['data-preview="middle"']]); expect([look.style(asked!, 'border-style', '::after'), look.style(asked!, 'background-color', '::after'), circle(asked!), text(asked!)]).toEqual(['dashed', 'transparent', 'transparent', color('text')]);
  });

  it('[CALENDAR-20] while the calendar loads, its days are quiet without a line through them', () => {
    const day = one('', refused, 'aria-busy="true"'); expect([look.style(day, 'text-decoration'), cursor(day)]).toEqual(['none', 'progress']); expect(look.ratio(text(day))).toBeGreaterThanOrEqual(4.5);
  });
});

describe('forced colours', () => {
  const look = palette('dga', 'light', ['(forced-colors: active)']);
  it('[CALENDAR-13][CALENDAR-14] today, the chosen day, the focus and an unavailable day have the colours of the system', () => {
    expect(look.style(one('', today), 'border-color', '::before')).toBe('CanvasText');
    const picked = one(chosen, today); expect([look.style(picked, 'background-color', '::before'), look.style(picked, 'color'), look.style(picked, 'forced-color-adjust')]).toEqual(['Highlight', 'HighlightText', 'none']); expect(look.style(picked, 'border-width', '::before')).toBe('3px');
    expect(look.style(one('', 'data-is="focus-visible focus"'), 'outline-color', '::before')).toBe('CanvasText');
    for (const day of [refused, 'disabled']) expect(look.style(one('', day), 'color')).toBe('GrayText');
    expect(look.style(one('', refused, 'aria-busy="true"'), 'color')).not.toBe('GrayText');
  });
  it('[RANGE-CALENDAR-02] the band keeps its lines', () => {
    const middle = one('aria-selected="true" data-range="middle"'); expect([look.style(middle, 'border-color', '::after'), look.style(middle, 'forced-color-adjust', '::after')]).toEqual(['Highlight', 'none']);
  });
});

it('[CALENDAR-12] a screen below 48rem shows the first of two months, and no rule of the sheet needs :has() for that', () => {
  document.body.innerHTML = '<section class="hw-calendar" data-months="2"><div class="hw-calendar-months"><div class="hw-calendar-month"></div><div class="hw-calendar-month"></div></div></section>';
  const [first, second] = document.querySelectorAll('.hw-calendar-month'), narrow = ['(max-width: 47.999rem)'];
  expect(cascade(css, second!, 'display', narrow)).toBe('none'); expect(cascade(css, first!, 'display', narrow)).toBeUndefined(); expect(cascade(css, second!, 'display', ['(min-width: 48rem)'])).toBeUndefined();
});
it('[CALENDAR-14][CALENDAR-20] nothing takes room for a message or a footer that is not there', () => {
  document.body.innerHTML = '<p class="hw-calendar-message"></p><p class="hw-calendar-message">Loading</p><div class="hw-calendar-footer"></div>';
  const [empty, said] = document.querySelectorAll('p'); expect(cascade(css, empty!, 'margin-block-start') ?? cascade(css, empty!, 'margin')).toBe('0'); expect(cascade(css, said!, 'margin-block-start')).toBe('var(--hw-space-2)');
  expect(cascade(css, document.querySelector('div')!, 'display')).toBe('none');
});
