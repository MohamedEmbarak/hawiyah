// The arithmetic of Slider and RangeSlider, and the pointer on a track with two thumbs. tests/host/range-slider.spec.ts proves
// the pointer in three browsers; here the layout is written by hand.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { bindSlider, getMarkForKey, getRangeMidpoint, getRangeOrigin, getRangeProgress, getSliderMarks, getSliderScale, moveRangeThumb, nearestMark } from '../src/internal.js';
import { resetTextWarnings } from '../src/index.js';

afterEach(() => { vi.restoreAllMocks(); resetTextWarnings(); document.body.replaceChildren(); });
const marks = [{ value: 0, label: 'Village' }, { value: 25 }, { value: 50, label: 'Town' }, { value: 100, label: 'City' }];

describe('getRangeProgress and getRangeOrigin', () => {
  it('[SLIDER-TRACK-01] give the place of a value between the two ends', () => {
    expect([getRangeProgress(0, 0, 100), getRangeProgress(100, 0, 100), getRangeProgress(25, 0, 100), getRangeProgress(-5, -10, 10)]).toEqual([0, 1, 0.25, 0.25]);
    expect([getRangeProgress(-1, 0, 100), getRangeProgress(101, 0, 100)]).toEqual([0, 1]);
  });
  it('[SLIDER-TRACK-01] stand at the start on a scale without a length, and without a number', () => {
    expect([getRangeProgress(5, 5, 5), getRangeProgress(5, 9, 1), getRangeProgress(NaN, 0, 10), getRangeProgress(5, 0, Infinity)]).toEqual([0, 0, 0, 0]);
  });
  it('[SLIDER-TRACK-02] put an origin at an end outside, so that the fill reaches the end of the track', () => {
    expect([undefined, 0, -4, 5, 10, 12].map(origin => getRangeOrigin(origin, 0, 10))).toEqual([-1, -1, -1, 0.5, 2, 2]);
    expect(getRangeOrigin(0, -10, 10)).toBe(0.5);
  });
});

describe('getRangeMidpoint', () => {
  // tests/host/slider.spec.ts compares the same scales with the input of three browsers.
  it('[SLIDER-START-01] is the middle of the scale on the nearest step, and the higher one of two', () => {
    for (const [min, max, step, middle] of [[0, 100, 1, 50], [0, 5, 1, 3], [1, 10, 1, 6], [0, 1, 0.1, 0.5], [0, 0.7, 0.1, 0.4], [-3, 4, 0.5, 0.5], [0, 10, 3, 6], [0, 10, 4, 4], [0, 10, 20, 0], [-20, 20, 5, 0], [0.1, 0.8, 0.1, 0.5]] as const) expect(getRangeMidpoint(min, max, step), `${min} to ${max} by ${step}`).toBe(middle);
  });
  it('[SLIDER-START-01] is min on an empty scale, the middle without steps, and takes 1 for a step that is none', () => {
    expect([getRangeMidpoint(4, 4), getRangeMidpoint(9, 1), getRangeMidpoint(0, 5, 'any'), getRangeMidpoint(0, 5, 'ANY '), getRangeMidpoint(0, 5), getRangeMidpoint(0, 5, 0), getRangeMidpoint(0, 5, -2), getRangeMidpoint(0, 5, 'x'), getRangeMidpoint(0, 5, '2')]).toEqual([4, 9, 2.5, 2.5, 3, 3, 3, 3, 2]);
  });
});

describe('getSliderScale', () => {
  it('[SLIDER-START-01] reads the numbers of the attributes, and 0 to 100 without them', () => {
    expect(getSliderScale({})).toMatchObject({ min: 0, max: 100, step: undefined, start: 50 }); expect(getSliderScale({ min: '10', max: '20', step: '4' })).toMatchObject({ min: 10, max: 20, step: '4', start: 14 });
    // A slider that is not limited to its marks keeps its scale and takes every value that the browser offers.
    const free = getSliderScale({ marks: [{ value: 5 }, { value: 8 }] }); expect(free).toMatchObject({ min: 0, max: 100, start: 50 }); expect(free.stops).toBeUndefined(); expect(free.nearest(12.3)).toBe(12.3);
  });
  it('[SLIDER-MARKS-03] takes the outer marks as its ends when it stops only there, and starts at the one in the middle', () => {
    const scale = getSliderScale({ marks: [marks[3]!, marks[1]!, marks[2]!], snapToMarks: true, step: 10 });
    expect(scale).toMatchObject({ min: 25, max: 100, step: 'any', start: 50 }); expect([scale.nearest(30), scale.nearest(90)]).toEqual([25, 100]);
    expect(getSliderScale({ marks, snapToMarks: true, min: 0, max: 200 })).toMatchObject({ min: 0, max: 200, start: 100 }); expect(getSliderScale({ snapToMarks: true, marks: [] })).toMatchObject({ min: 0, max: 100, step: undefined });
  });
});

describe('marks', () => {
  it('[SLIDER-MARKS-03] never stops at a mark outside the scale', () => {
    const marks = [0, 50, 70].map(value => ({ value })), scale = getSliderScale({ max: 60, marks, snapToMarks: true });
    expect([scale.stops!.map(mark => mark.value), scale.nearest(60), scale.above(60)]).toEqual([[0, 50], 50, 60]); expect(getSliderScale({ min: 80, max: 90, marks, snapToMarks: true }).stops).toBeUndefined();
  });
  it('[SLIDER-MARKS-01] stand at the place of their value, in order, and say whether the fill reaches them', () => {
    expect(getSliderMarks('Slider', [marks[3]!, marks[0]!, marks[1]!], { min: 0, max: 100 }, 0, 25)).toEqual([{ value: 0, label: 'Village', place: 0, active: true }, { value: 25, place: 0.25, active: true }, { value: 100, label: 'City', place: 1, active: false }]);
    // The fill of a slider with an origin can end before it began.
    expect(getSliderMarks('Slider', marks, { min: 0, max: 100 }, 50, 25).map(mark => mark.active)).toEqual([false, true, true, false]);
  });
  it('[SLIDER-MARKS-02] outside the scale are left out, with one warning', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}), read = () => getSliderMarks('Slider', marks, { min: 10, max: 60 }, 10, 20).map(mark => mark.value);
    expect(read()).toEqual([25, 50]); read(); expect(warn.mock.calls).toEqual([['Hawiyah: Slider leaves out the marks at 0, 100, because they lie outside min (10) and max (60).']]);
  });
  it('[SLIDER-MARKS-03] nearestMark finds the nearer one, and the higher one of two', () => {
    expect([12, 13, 37.5, 74, 75, 400, -9].map(value => nearestMark(value, marks))).toEqual([0, 25, 50, 50, 100, 100, 0]);
    expect(nearestMark(75, [...marks].reverse())).toBe(100); expect(nearestMark(7, [])).toBe(7);
  });
  it('[SLIDER-MARKS-03] the keys go from mark to mark, in the direction of the text', () => {
    const go = (key: string, value: number, direction: 'ltr' | 'rtl' = 'ltr') => getMarkForKey(key, value, marks, direction);
    expect(['ArrowRight', 'ArrowUp', 'PageUp', 'ArrowLeft', 'ArrowDown', 'PageDown', 'Home', 'End'].map(key => go(key, 25))).toEqual([50, 50, 50, 0, 0, 0, 0, 100]);
    expect([go('ArrowRight', 25, 'rtl'), go('ArrowLeft', 25, 'rtl'), go('ArrowUp', 25, 'rtl'), go('Home', 25, 'rtl')]).toEqual([0, 50, 50, 0]);
    expect([go('ArrowRight', 100), go('ArrowLeft', 0), go('ArrowRight', 30), go('Tab', 25), go('a', 25)]).toEqual([100, 0, 50, undefined, undefined]);
    expect([getMarkForKey('End', 7, [], 'ltr'), getMarkForKey('ArrowUp', 7, [], 'ltr')]).toEqual([7, 7]);
  });
});

describe('moveRangeThumb', () => {
  const scale = getSliderScale({ min: 0, max: 100, step: 5 });
  it('[RANGE-DISTANCE-01] stops a thumb at the distance from the other one, which stays where it is', () => {
    expect([moveRangeThumb([20, 60], 'lower', 55, scale, 20), moveRangeThumb([20, 60], 'upper', 30, scale, 20), moveRangeThumb([20, 60], 'lower', 30, scale, 20)]).toEqual([[40, 60], [20, 40], [30, 60]]);
    expect([moveRangeThumb([20, 60], 'lower', 80, scale), moveRangeThumb([20, 60], 'upper', 0, scale)]).toEqual([[60, 60], [20, 20]]);
  });
  it('[RANGE-DISTANCE-01] stops on a value of the scale that keeps the distance', () => {
    expect([moveRangeThumb([20, 60], 'lower', 55, scale, 12), moveRangeThumb([20, 60], 'upper', 0, scale, 12)]).toEqual([[45, 60], [20, 35]]);
    const decimals = getSliderScale({ min: 0, max: 1, step: 0.1 }); expect(moveRangeThumb([0.1, 0.9], 'lower', 0.8, decimals, 0.2)).toEqual([0.7, 0.9]);
    const stops = getSliderScale({ marks, snapToMarks: true }); expect([moveRangeThumb([0, 100], 'lower', 95, stops, 30), moveRangeThumb([0, 100], 'upper', 5, stops, 30), moveRangeThumb([0, 100], 'lower', 30, stops)]).toEqual([[50, 100], [0, 50], [25, 100]]);
  });
  it('[RANGE-DISTANCE-01] gives way where the other thumb leaves no room, and starts from a pair that is closer', () => {
    expect([moveRangeThumb([0, 10], 'lower', 5, scale, 20), moveRangeThumb([95, 100], 'upper', 95, scale, 20), moveRangeThumb([50, 55], 'upper', 60, scale, 20), moveRangeThumb([60, 40], 'lower', 90, scale)]).toEqual([[0, 10], [95, 100], [50, 70], [40, 40]]);
  });
  it('[RANGE-DISTANCE-02] a distance longer than the scale leaves the whole scale, with one warning', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect([moveRangeThumb([20, 60], 'lower', 30, scale, 101), moveRangeThumb([20, 60], 'upper', 70, scale, 101)]).toEqual([[0, 100], [0, 100]]);
    expect(warn.mock.calls).toEqual([['Hawiyah: minDistance (101) of RangeSlider is larger than the scale from 0 to 100, so only the whole scale can be chosen.']]);
  });
});

describe('bindSlider', () => {
  /** A form with one input, whose listener reports each value to the binding as an adapter does. */
  function slider(attributes: string, stops?: typeof marks) {
    document.body.innerHTML = `<form><input type="range" ${attributes}></form>`;
    const input = document.querySelector('input')!, events: string[] = [], finished = vi.fn<(from: number) => void>(); let held = input.valueAsNumber;
    const binding = bindSlider<number>(input, { stops: () => stops, onFinish: finished });
    input.addEventListener('input', () => { binding.step(held); held = input.valueAsNumber; });
    for (const type of ['input', 'change']) document.querySelector('form')!.addEventListener(type, () => events.push(`${type}:${input.value}`));
    const press = (key: string, options: KeyboardEventInit = {}) => { const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options }); input.dispatchEvent(event); return event.defaultPrevented; };
    const point = () => { const event = new MouseEvent('pointerdown', { bubbles: true, cancelable: true }); input.dispatchEvent(event); return event.defaultPrevented; };
    /** The events of the browser while the pointer drags the thumb over these values. */
    const drag = (...values: number[]) => { point(); for (const value of values) { input.valueAsNumber = value; input.dispatchEvent(new Event('input', { bubbles: true })); } }, release = () => input.dispatchEvent(new Event('change', { bubbles: true }));
    return { input, events, finished, binding, press, point, drag, release, write: (value: number) => { input.valueAsNumber = held = value; } };
  }
  it('[SLIDER-COMMIT-01] tells the end of a change with the value held before it', () => {
    const { finished, drag, release } = slider('value="10"'); drag(20, 30, 40); expect(finished).not.toHaveBeenCalled(); release(); release(); expect(finished.mock.calls).toEqual([[10]]); drag(41); release(); expect(finished.mock.calls).toEqual([[10], [40]]);
  });
  it('[SLIDER-COMMIT-01] forgets a press that the browser did not finish, because it ended where it began', () => {
    const { finished, drag, release, write } = slider('value="50"'); drag(60, 50); write(70); drag(50); release(); expect(finished.mock.calls).toEqual([[70]]);
  });
  it('[SLIDER-COMMIT-01] a change that no reader made has no end', () => { const { finished, release, write } = slider('value="50"'); write(20); release(); expect(finished).not.toHaveBeenCalled(); });
  it('[SLIDER-COMMIT-02] the end of the gesture finishes a change for which WebKit sends no event, once', () => {
    vi.useFakeTimers();
    try {
      const { input, finished, press, point, drag, release, write, binding } = slider('value="10"'), up = () => document.dispatchEvent(new MouseEvent('pointerup', { bubbles: true }));
      drag(20, 30); up(); expect(finished).not.toHaveBeenCalled(); vi.runAllTimers(); expect(finished.mock.calls).toEqual([[10]]);
      // The browser reports it itself, and a second pointer that is let go belongs to no change.
      finished.mockClear(); drag(40); up(); release(); vi.runAllTimers(); up(); vi.runAllTimers(); expect(finished.mock.calls).toEqual([[30]]);
      // The browser has taken the pointer of a finger, whose touch still ends.
      finished.mockClear(); drag(50); input.dispatchEvent(new Event('touchend', { bubbles: true })); vi.runAllTimers(); expect(finished.mock.calls).toEqual([[40]]);
      // A key that the browser answers: its value follows the event.
      finished.mockClear(); press('ArrowRight'); input.valueAsNumber = 51; input.dispatchEvent(new Event('input', { bubbles: true })); vi.runAllTimers(); expect(finished.mock.calls).toEqual([[50]]);
      finished.mockClear(); write(60); point(); up(); vi.runAllTimers(); drag(70); up(); binding.destroy(); vi.runAllTimers(); expect(finished).not.toHaveBeenCalled();
    } finally { vi.useRealTimers(); }
  });
  it('[SLIDER-READONLY-01] a read-only slider stays where it is, and leaves the other keys and the way back of the browser', () => {
    const { input, press, point } = slider('value="50" aria-readonly="true"', marks);
    expect([point(), press('ArrowLeft'), press('PageDown'), press('End'), press('Home', { ctrlKey: true })]).toEqual([true, true, true, true, true]); expect([press('Tab'), press('ArrowLeft', { altKey: true })]).toEqual([false, false]); expect(input.value).toBe('50');
    input.removeAttribute('aria-readonly'); expect(point()).toBe(false);
  });
  it('[SLIDER-MARKS-03] the keys go from mark to mark and send the events of the browser once', () => {
    const { input, events, finished, press } = slider('step="any" value="25"', marks);
    expect(press('ArrowRight')).toBe(true); expect(events).toEqual(['input:50', 'change:50']); expect(finished.mock.calls).toEqual([[25]]);
    expect(press('End')).toBe(true); events.length = 0; expect(press('ArrowRight')).toBe(true); expect(events).toEqual([]);
    expect([press('ArrowLeft', { altKey: true }), press('ArrowLeft', { ctrlKey: true }), press('Tab')]).toEqual([false, false, false]); expect(input.value).toBe('100');
    input.disabled = true; expect(press('Home')).toBe(false); expect(input.value).toBe('100');
  });
  it('[SLIDER-MARKS-03] without marks the keys stay with the browser, and after the end it hears nothing', () => {
    const free = slider('value="25"'); expect(free.press('ArrowRight')).toBe(false); expect(free.events).toEqual([]);
    const ended = slider('value="25"', marks); ended.binding.destroy(); expect(ended.press('ArrowRight')).toBe(false); ended.drag(30); ended.release(); expect(ended.finished).not.toHaveBeenCalled();
  });
});

describe('bindSlider on a track with two thumbs', () => {
  /** A track of 420 pixels from the left edge: a thumb of 20 pixels leaves 400 for the scale, so 4 pixels are one percent. */
  function range(values: [number, number], attributes = 'min="0" max="100"', style = '') {
    document.body.innerHTML = `<div style="${style}"><input type="range" ${attributes} value="${values[0]}"><input type="range" ${attributes} value="${values[1]}"></div><button>Beside</button>`;
    const track = document.querySelector('div')!, [lower, upper] = document.querySelectorAll('input') as unknown as [HTMLInputElement, HTMLInputElement], events: string[] = [];
    vi.spyOn(track, 'getBoundingClientRect').mockReturnValue({ left: 0, width: 420 } as DOMRect);
    for (const [thumb, input] of [['lower', lower], ['upper', upper]] as const) {
      input.addEventListener('input', () => { events.push(`${thumb} ${input.value}`); const next = moveRangeThumb([Number(lower.dataset.held ?? values[0]), Number(upper.dataset.held ?? values[1])], thumb, input.valueAsNumber, getSliderScale({ min: 0, max: 100 })); [lower, upper].forEach((each, index) => { each.value = each.dataset.held = String(next[index]); }); });
      input.addEventListener('change', () => events.push(`${thumb} change`));
    }
    const binding = bindSlider<number>(track, { stops: () => undefined, onFinish() {} });
    return { track, lower, upper, events, binding, shown: () => [lower.value, upper.value] };
  }
  const at = (percent: number, rtl = false) => 10 + 4 * (rtl ? 100 - percent : percent);
  function send(target: EventTarget, type: string, clientX: number, options: PointerEventInit = {}) {
    target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, isPrimary: true, pointerId: 1, pointerType: 'mouse', clientX, clientY: 0, ...options }));
  }

  it('[RANGE-TRACK-01] a press on the track moves the nearer thumb and gives it the focus, and a movement goes on', () => {
    const { track, lower, upper, events, shown } = range([20, 60]);
    send(track, 'pointerdown', at(30)); expect(shown()).toEqual(['30', '60']); expect(document.activeElement).toBe(lower); expect(events).toEqual(['lower 30']);
    send(document, 'pointermove', at(50)); expect(shown()).toEqual(['50', '60']); send(document, 'pointerup', at(50)); expect(events).toEqual(['lower 30', 'lower 50', 'lower change']); send(document, 'pointermove', at(10)); expect(shown()).toEqual(['50', '60']);
    events.length = 0; send(track, 'pointerdown', at(90)); expect(document.activeElement).toBe(upper); send(document, 'pointerup', at(90)); expect(shown()).toEqual(['50', '90']); expect(events).toEqual(['upper 90', 'upper change']);
  });
  it('[RANGE-TRACK-01] a movement that ends where it began sends no change', () => {
    const { track, events, shown } = range([20, 60]); send(track, 'pointerdown', at(30)); send(document, 'pointermove', at(20)); send(document, 'pointerup', at(20)); expect(shown()).toEqual(['20', '60']); expect(events).toEqual(['lower 30', 'lower 20']);
  });
  it('[RANGE-TRACK-01] the left half is the higher one in a page from right to left', () => {
    const { track, shown } = range([20, 60], undefined, 'direction: rtl');
    send(track, 'pointerdown', at(80, true)); send(document, 'pointerup', at(80, true)); expect(shown()).toEqual(['20', '80']); send(track, 'pointerdown', 420); expect(shown()).toEqual(['0', '80']);
  });
  it('[RANGE-TRACK-02] two thumbs at one value part in the direction of the movement', () => {
    for (const [way, expected] of [[-1, ['30', '50']], [1, ['50', '70']]] as const) {
      const { track, lower, upper, shown } = range([50, 50]); send(track, 'pointerdown', at(51)); expect(shown()).toEqual(['50', '50']);
      send(document, 'pointermove', at(51 + 20 * way)); expect(shown()).toEqual(expected); expect(document.activeElement).toBe(way < 0 ? lower : upper); send(document, 'pointerup', at(51 + 20 * way));
    }
    // An unsteady hand at first: the way back past the other thumb takes the other one.
    const unsteady = range([50, 50]); send(unsteady.track, 'pointerdown', at(50)); send(document, 'pointermove', at(49)); send(document, 'pointermove', at(70)); send(document, 'pointermove', at(71)); send(document, 'pointerup', at(71)); expect(unsteady.shown()).toEqual(['50', '71']);
    // Beside them the side of the press decides.
    const { track, shown } = range([50, 50]); send(track, 'pointerdown', at(80)); send(document, 'pointerup', at(80)); expect(shown()).toEqual(['50', '80']);
  });
  it('[RANGE-TRACK-02] at an end the thumb takes the focus that can still move', () => {
    for (const [values, side] of [[[100, 100], 'lower'], [[0, 0], 'upper']] as const) { const parts = range([...values]); send(parts.track, 'pointerdown', at(values[0])); send(document, 'pointerup', at(values[0])); expect(document.activeElement).toBe(parts[side]); expect(parts.events).toEqual([]); }
  });
  it('[RANGE-TRACK-03] a finger that scrolls the page changes nothing, a tap and a movement along the track do', () => {
    const touch = { pointerType: 'touch' }, { track, events, shown } = range([20, 60]);
    send(track, 'pointerdown', at(40), touch); send(document, 'pointermove', at(40), { ...touch, clientY: 30 }); send(document, 'pointerup', at(40), { ...touch, clientY: 60 }); expect(events).toEqual([]);
    send(track, 'pointerdown', at(50), touch); send(document, 'pointercancel', 0, touch); expect(events).toEqual([]);
    send(track, 'pointerdown', at(50), touch); expect(events).toEqual([]); send(document, 'pointerup', at(50), touch); expect(shown()).toEqual(['20', '50']);
    // The browser takes the finger after it has moved the thumb: the thumb goes back, and nothing was changed.
    events.length = 0; send(track, 'pointerdown', at(30), touch); send(document, 'pointermove', at(40), touch); expect(shown()).toEqual(['40', '50']); send(document, 'pointercancel', 0, touch); expect(shown()).toEqual(['20', '50']); expect(events).toEqual(['lower 40', 'lower 20']);
  });
  it('[RANGE-TRACK-04] nothing moves without permission, with another button, with a second finger and after the end', () => {
    const { track, lower, upper, events, binding } = range([20, 60]);
    send(track, 'pointerdown', at(30), { button: 2 }); send(track, 'pointerdown', at(30), { isPrimary: false }); send(upper, 'pointerdown', at(30)); expect(events).toEqual([]);
    for (const [name, value] of [['disabled', ''], ['aria-readonly', 'true']] as const) { for (const input of [lower, upper]) input.setAttribute(name, value); send(track, 'pointerdown', at(30)); send(document, 'pointermove', at(40)); expect(events, name).toEqual([]); expect(document.activeElement).toBe(document.body); for (const input of [lower, upper]) input.removeAttribute(name); }
    send(track, 'pointerdown', at(30)); expect(events).toEqual(['lower 30']); binding.destroy(); send(document, 'pointermove', at(50)); send(track, 'pointerdown', at(90)); expect(events).toHaveLength(1);
  });
  it('[RANGE-TRACK-05] a press on the track leaves the focus with the thumb, and a scale without steps takes every value', () => {
    const { track, shown } = range([1, 90], 'min="0" max="100" step="any"'); const press = new MouseEvent('mousedown', { bubbles: true, cancelable: true }); track.dispatchEvent(press); expect(press.defaultPrevented).toBe(true);
    send(track, 'pointerdown', at(25.5)); expect(shown()).toEqual(['25.5', '90']);
  });
});
