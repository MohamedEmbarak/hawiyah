import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createHoverTimer, type HoverTimer, type HoverTimerOptions } from '../src/internal.js';
import { countListeners } from './fixtures/layout';

let timers: HoverTimer[] = []; let visibleFocus: Set<Element>;
beforeEach(() => {
  vi.useFakeTimers(); visibleFocus = new Set(); const { matches } = Element.prototype;
  vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector: string) { return selector === ':focus-visible' ? visibleFocus.has(this) : matches.call(this, selector); });
});
afterEach(() => { for (const timer of timers.splice(0)) timer.destroy(); vi.useRealTimers(); vi.restoreAllMocks(); document.body.replaceChildren(); });

const send = (target: EventTarget, type: string, options: PointerEventInit = {}) => { const event = new PointerEvent(type, { bubbles: !/enter|leave/.test(type), cancelable: true, pointerType: 'mouse', pointerId: 1, ...options }); target.dispatchEvent(event); return event; };
const touch = { pointerType: 'touch', pointerId: 7 };
const enter = (target: Element) => send(target, 'pointerenter'); const leave = (target: Element) => send(target, 'pointerleave');
const focus = (target: HTMLElement, visible = true) => { if (visible) visibleFocus.add(target); target.focus(); };
const wait = (time: number) => vi.advanceTimersByTime(time);
/** A trigger, what it opens, and the changes that the component hears. */
function part(markup = '<button>Delete</button>', options: Partial<HoverTimerOptions> = {}, parent: Element = document.body) {
  const holder = document.createElement('div'); holder.innerHTML = `${markup}<div role="tooltip" tabindex="-1"></div>`; parent.append(holder);
  const trigger = holder.firstElementChild as HTMLElement; const panel = holder.lastElementChild as HTMLElement; const changes: boolean[] = [];
  const timer = createHoverTimer(document, { openDelay: 300, closeDelay: 120, onChange: open => changes.push(open), ...options }); timers.push(timer); timer.bind(trigger, panel); return { trigger, panel, changes, timer };
}

describe('createHoverTimer', () => {
  it('[HOVER-01] opens when the pointer has rested on the trigger, and not when it only crosses it', () => {
    const { trigger, changes, timer } = part(); enter(trigger); wait(299); expect(changes).toEqual([]); wait(1); expect(changes).toEqual([true]); expect(timer.open).toBe(true);
    leave(trigger); wait(119); expect(changes).toEqual([true]); wait(1); expect(changes).toEqual([true, false]); wait(1000); enter(trigger); wait(200); leave(trigger); wait(1000); expect(changes).toEqual([true, false]); expect(vi.getTimerCount()).toBe(0);
  });
  it('[HOVER-01] stays open on the way from the trigger to the tooltip and back', () => {
    const { trigger, panel, changes } = part(); enter(trigger); wait(300); leave(trigger); wait(100); enter(panel); wait(1000); leave(panel); wait(100); enter(trigger); wait(1000); expect(changes).toEqual([true]); leave(trigger); wait(120); expect(changes).toEqual([true, false]);
  });
  it('[HOVER-01] reads its two times when they are needed', () => {
    let openDelay = 50; const trigger = document.createElement('button'); document.body.append(trigger); const changes: boolean[] = [];
    const timer = createHoverTimer(document, { get openDelay() { return openDelay; }, closeDelay: 0, onChange: open => changes.push(open) }); timers.push(timer); timer.bind(trigger); enter(trigger); wait(50); expect(changes).toEqual([true]);
    leave(trigger); wait(1000); openDelay = 500; enter(trigger); wait(499); expect(changes).toEqual([true, false]); wait(1); expect(changes).toEqual([true, false, true]);
  });
  it('[HOVER-02] opens at once while another one is open or has just closed, and closes the other', () => {
    const log: string[] = []; const [first, second] = ['first', 'second'].map(name => part(undefined, { onChange: open => log.push(`${name} ${open}`) })) as [ReturnType<typeof part>, ReturnType<typeof part>];
    enter(first.trigger); wait(300); leave(first.trigger); enter(second.trigger); expect(log).toEqual(['first true', 'first false', 'second true']); expect(first.timer.open).toBe(false);
    leave(second.trigger); wait(120 + 399); enter(first.trigger); expect(log.slice(3)).toEqual(['second false', 'first true']); leave(first.trigger); wait(120 + 400); enter(second.trigger); expect(log).toHaveLength(6); wait(300); expect(log.at(-1)).toBe('second true');
  });
  it('[HOVER-02] keeps panels and tooltips apart', () => {
    const tooltip = part(); const panel = part('<button aria-expanded="false">Help</button>', { kind: 'panel' }); enter(tooltip.trigger); wait(300); enter(panel.trigger); expect(panel.changes).toEqual([]); wait(300); expect(panel.changes).toEqual([true]); expect(tooltip.changes).toEqual([true]);
  });
  it('[HOVER-03] opens at once with the visible focus of the keyboard and closes when the focus leaves', () => {
    const { trigger, changes } = part(); const other = part().trigger; focus(trigger); expect(changes).toEqual([true]); other.focus(); expect(changes).toEqual([true, false]);
    focus(trigger, true); visibleFocus.clear(); other.focus(); changes.length = 0; trigger.focus(); expect(changes).toEqual([]);
  });
  it('[HOVER-03] stays while the keyboard focus or the pointer still holds it', () => {
    const { trigger, changes } = part(); focus(trigger); enter(trigger); leave(trigger); wait(1000); expect(changes).toEqual([true]); enter(trigger); trigger.blur(); wait(1000); expect(changes).toEqual([true]); leave(trigger); wait(120); expect(changes).toEqual([true, false]);
  });
  it('[HOVER-03] a focus that a press brings opens nothing, also in a field that always shows it', () => {
    const { trigger, changes } = part('<input>'); send(trigger, 'pointerdown'); focus(trigger); send(trigger, 'pointerup'); trigger.click(); expect(changes).toEqual([]);
    trigger.blur(); focus(trigger); expect(changes).toEqual([true]);
  });
  it('[HOVER-03] opens for the keyboard after a press that brought no focus, as in Safari', () => {
    const { trigger, changes } = part(); enter(trigger); send(trigger, 'pointerdown'); send(trigger, 'pointerup'); leave(trigger); focus(trigger); expect(changes).toEqual([true]); trigger.blur();
    send(trigger, 'pointerdown', touch); send(trigger, 'pointercancel', touch); focus(trigger); expect(changes).toEqual([true, false, true]);
  });
  it('[HOVER-03] opens for the keyboard after a finger that slipped off the trigger, for which the browser sends no click', () => {
    const { trigger, changes } = part(); const away = { ...touch, clientX: 80 }; send(trigger, 'pointerdown', touch); send(trigger, 'pointermove', away); send(trigger, 'pointerup', away); wait(400); focus(trigger); expect(changes).toEqual([true]);
    // The focus of a tap comes when the finger has gone, and its click right after.
    const field = part('<input>'); send(field.trigger, 'pointerdown', touch); send(field.trigger, 'pointerup', touch); wait(300); focus(field.trigger); field.trigger.click(); expect(field.changes).toEqual([]);
  });
  it('[HOVER-04] closes when the trigger is pressed, and stays closed until the pointer has left or the focus has moved', () => {
    const { trigger, changes } = part(); enter(trigger); wait(300); send(trigger, 'pointerdown'); expect(changes).toEqual([true, false]); send(trigger, 'pointerup'); trigger.click(); wait(2000); expect(changes).toEqual([true, false]);
    leave(trigger); wait(2000); enter(trigger); wait(300); expect(changes).toEqual([true, false, true]); leave(trigger); wait(2000); changes.length = 0;
    // Enter and Space press the button with a click.
    focus(trigger); trigger.click(); expect(changes).toEqual([true, false]); wait(2000); trigger.blur(); focus(trigger); expect(changes).toEqual([true, false, true]);
  });
  it('[HOVER-04] a radio button that an arrow key reaches and presses keeps its name in view', () => {
    const { trigger, changes } = part('<label><input type="radio"></label>'), radio = trigger.querySelector('input')!; focus(radio); expect(changes).toEqual([true]);
    radio.click(); expect(radio.checked).toBe(true); wait(1000); expect(changes).toEqual([true]);
  });
  it('[HOVER-04] a press before the time is up drops the opening', () => { const { trigger, changes } = part(); enter(trigger); wait(200); send(trigger, 'pointerdown'); wait(1000); expect(changes).toEqual([]); });
  it('[HOVER-04] opens nothing over the menu of the trigger', () => {
    const { trigger, changes } = part('<button aria-expanded="true">Menu</button>'); enter(trigger); wait(1000); focus(trigger); expect(changes).toEqual([]); trigger.blur(); leave(trigger);
    trigger.setAttribute('aria-expanded', 'false'); enter(trigger); wait(100); trigger.setAttribute('aria-expanded', 'true'); wait(1000); expect(changes).toEqual([]);
    leave(trigger); send(trigger, 'pointerdown', touch); wait(600); expect(changes).toEqual([]);
  });
  it('[HOVER-04] after Escape the focus does not hold it any longer', () => {
    const { trigger, changes, timer } = part(); focus(trigger); timer.close(); expect(changes).toEqual([true, false]); wait(1000); enter(trigger); wait(300); leave(trigger); wait(120); expect(changes).toEqual([true, false, true, false]);
  });
  it('[HOVER-05] show() and close() work without a delay and report only a change', () => { const { changes, timer } = part(); timer.show(); timer.show(); expect(changes).toEqual([true]); timer.close(); timer.close(); expect(changes).toEqual([true, false]); });
  it('[HOVER-05] a touch never opens by hovering, and a tap opens nothing', () => {
    const { trigger, changes } = part(); send(trigger, 'pointerenter', touch); send(trigger, 'pointerdown', touch); wait(100); send(trigger, 'pointerup', touch); send(trigger, 'pointerleave', touch); focus(trigger, false); trigger.click(); wait(2000); expect(changes).toEqual([]);
  });
  it('[HOVER-05] closes with the dialog around its trigger', () => {
    const dialog = document.createElement('dialog'); const other = document.createElement('dialog'); dialog.open = true; document.body.append(dialog, other); const { trigger, changes } = part(undefined, {}, dialog); focus(trigger); other.dispatchEvent(new Event('close')); expect(changes).toEqual([true]);
    dialog.open = false; dialog.dispatchEvent(new Event('close')); expect(changes).toEqual([true, false]);
  });
  it('[HOVER-05] listens to a new trigger in place of the earlier one, and without a panel', () => {
    const { trigger, changes, timer } = part(); const second = document.createElement('button'); document.body.append(second); const end = timer.bind(second); enter(trigger); wait(300); expect(changes).toEqual([]); enter(second); wait(300); expect(changes).toEqual([true]); leave(second); wait(120); expect(changes).toEqual([true, false]);
    end(); end(); wait(1000); enter(second); wait(1000); expect(changes).toEqual([true, false]);
  });

  describe('a long press', () => {
    const down = (target: Element, options: PointerEventInit = {}) => send(target, 'pointerdown', { ...touch, clientX: 50, clientY: 50, ...options });
    it('[HOVER-06] opens on a button after half a second, and stays when the finger has left', () => {
      const { trigger, changes } = part(); down(trigger); wait(499); expect(changes).toEqual([]); wait(1); expect(changes).toEqual([true]); send(trigger, 'pointerup', touch); send(trigger, 'pointerleave', touch); wait(60_000); expect(changes).toEqual([true]);
      send(document.body, 'pointerdown', touch); expect(changes).toEqual([true, false]);
    });
    it('[HOVER-06] is dropped by lifting earlier, by a scroll, by a second finger and by moving ten pixels', () => {
      const { trigger, changes } = part(); down(trigger); wait(400); send(trigger, 'pointerup', touch); wait(1000); down(trigger); wait(400); send(trigger, 'pointercancel', touch); wait(1000);
      down(trigger); wait(400); send(document.body, 'pointerdown', { ...touch, pointerId: 8 }); wait(1000); send(trigger, 'pointerup', touch); down(trigger); send(trigger, 'pointermove', { ...touch, clientX: 56, clientY: 58 }); wait(1000); expect(changes).toEqual([]); send(trigger, 'pointerup', touch);
      down(trigger); send(trigger, 'pointermove', { ...touch, clientX: 56, clientY: 57 }); send(trigger, 'pointermove', { ...touch, pointerId: 8, clientX: 500, clientY: 500 }); wait(500); expect(changes).toEqual([true]);
    });
    it('[HOVER-06] works on what is a button, also when it is unavailable, and leaves links, fields and text to the browser', () => {
      const opens = (markup: string) => { const { trigger, changes } = part(markup); down(trigger); wait(500); const opened = changes.length > 0; send(document.body, 'pointerdown', touch); return opened; };
      for (const markup of ['<button aria-disabled="true">A</button>', '<input type="submit">', '<div role="button">A</div>']) expect(opens(markup)).toBe(true); for (const markup of ['<a href="#">A</a>', '<a href="#" role="button">A</a>', '<span>A</span>', '<input>']) expect(opens(markup)).toBe(false);
      const { trigger, changes } = part(); send(trigger, 'pointerdown', { pointerType: 'pen' }); wait(500); expect(changes).toEqual([]);
    });
    it('[HOVER-06] works on a label too when the component asks for it, and holds back the choice that would follow', () => {
      const markup = '<label><input type="radio"></label>', plain = part(markup); down(plain.trigger); wait(1000); expect(plain.changes).toEqual([]); send(plain.trigger, 'pointerup', touch);
      const { trigger, changes } = part(markup, { longPress: true }), radio = trigger.querySelector('input')!; down(trigger); wait(500); expect(changes).toEqual([true]); send(trigger, 'pointerup', touch); trigger.click(); expect(radio.checked).toBe(false); trigger.click(); expect(radio.checked).toBe(true);
    });
    it('[HOVER-06] stops the one click that follows, before the application hears it', () => {
      const { trigger } = part(); const heard = vi.fn(); document.addEventListener('click', heard, true); trigger.addEventListener('click', heard);
      const click = () => { const event = new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }); trigger.dispatchEvent(event); return event; };
      down(trigger); wait(500); send(trigger, 'pointerup', touch); expect(click().defaultPrevented).toBe(true); expect(heard).not.toHaveBeenCalled(); expect(click().defaultPrevented).toBe(false); expect(heard).toHaveBeenCalledTimes(2);
      // The next tap works, and so does a click that comes much later.
      heard.mockClear(); down(trigger); wait(500); send(trigger, 'pointerup', touch); down(trigger); send(trigger, 'pointerup', touch); click(); expect(heard).toHaveBeenCalledTimes(2); down(trigger); wait(500); send(trigger, 'pointerup', touch); wait(400); click(); expect(heard).toHaveBeenCalledTimes(4); document.removeEventListener('click', heard, true);
    });
    it('[HOVER-06] keeps the menu of the area around the button closed while the finger is down and when it is lifted', () => {
      const area = vi.fn(); document.body.addEventListener('contextmenu', area); const { trigger } = part(); const menu = () => send(trigger, 'contextmenu').defaultPrevented;
      expect(menu()).toBe(false); down(trigger); expect(menu()).toBe(true); wait(500); send(trigger, 'pointerup', touch); expect(menu()).toBe(true); wait(400); expect(menu()).toBe(false); document.body.removeEventListener('contextmenu', area);
    });
    it('[HOVER-06] closes when something around the button scrolls, and not when something else does', () => {
      const area = document.createElement('div'); const other = document.createElement('div'); document.body.append(area, other); const { trigger, changes } = part(undefined, {}, area); down(trigger); wait(500); send(trigger, 'pointerup', touch); other.dispatchEvent(new Event('scroll')); expect(changes).toEqual([true]); area.dispatchEvent(new Event('scroll')); expect(changes).toEqual([true, false]);
      down(trigger); wait(500); document.dispatchEvent(new Event('scroll')); expect(changes).toEqual([true, false, true, false]);
    });
  });

  describe('for a panel', () => {
    const popover = () => part('<button aria-expanded="false">Help</button>', { kind: 'panel' });
    it('[HOVER-07] opens by hovering only: the focus and a long press open nothing', () => {
      const { trigger, changes } = popover(); focus(trigger); trigger.blur(); send(trigger, 'pointerdown', touch); wait(1000); expect(changes).toEqual([]); enter(trigger); wait(300); expect(changes).toEqual([true]); leave(trigger); wait(120); expect(changes).toEqual([true, false]);
    });
    it('[HOVER-07] hands the open panel over to the press, which keeps it open', () => {
      const { trigger, changes, timer } = popover(); enter(trigger); wait(300); trigger.setAttribute('aria-expanded', 'true'); send(trigger, 'pointerdown'); send(trigger, 'pointerup'); expect(timer.release()).toBe(true); expect(timer.open).toBe(false); expect(timer.release()).toBe(false);
      leave(trigger); wait(1000); enter(trigger); wait(1000); expect(changes).toEqual([true]);
    });
    it('[HOVER-07] a press drops the opening that waits, because the press opens it itself', () => { const { trigger, changes, timer } = popover(); enter(trigger); wait(200); send(trigger, 'pointerdown'); wait(1000); expect(changes).toEqual([]); expect(timer.release()).toBe(false); });
    it('[HOVER-07] stays while the focus is in the panel, and closes after it has left', () => {
      const { trigger, panel, changes } = popover(); enter(trigger); wait(300); panel.focus(); leave(trigger); wait(1000); expect(changes).toEqual([true]); panel.blur(); wait(120); expect(changes).toEqual([true, false]);
    });
    it('[HOVER-07] opens one panel at a time', () => { const [first, second] = [popover(), popover()]; enter(first!.trigger); wait(300); leave(first!.trigger); enter(second!.trigger); expect(first!.changes).toEqual([true, false]); expect(second!.changes).toEqual([true]); });
  });

  it('[HOVER-08] leaves nothing behind, whatever it was doing, and reports nothing', () => {
    const left = countListeners(); const states: Array<(built: ReturnType<typeof part>) => void> = [
      ({ trigger }) => enter(trigger), ({ trigger }) => { enter(trigger); wait(300); }, ({ trigger }) => { enter(trigger); wait(300); leave(trigger); }, ({ timer }) => timer.show(), ({ trigger }) => { send(trigger, 'pointerdown', touch); },
      ({ trigger }) => { send(trigger, 'pointerdown', touch); wait(500); }, ({ trigger }) => { send(trigger, 'pointerdown', touch); wait(500); send(trigger, 'pointerup', touch); },
    ];
    for (const state of states) { const built = part(); state(built); const { length } = built.changes; built.timer.destroy(); built.timer.destroy(); expect(left()).toEqual([]); expect(vi.getTimerCount()).toBe(0); expect(built.changes).toHaveLength(length); expect(built.timer.open).toBe(false); wait(1000); }
    // The record of the document is free again: the next one waits its full time.
    const next = part(); enter(next.trigger); expect(next.changes).toEqual([]);
  });
});
