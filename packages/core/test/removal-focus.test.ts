import { afterEach, describe, expect, it } from 'vitest';
import { prepareRemovalFocus } from '../src/index.js';

afterEach(() => { document.body.replaceChildren(); });
const list = (count = 3) => {
  document.body.innerHTML = `<button id="elsewhere">Elsewhere</button><section id="root" tabindex="-1"><ul>${Array.from({ length: count }, (_, index) => `<li id="item-${index}"><span>Item ${index}</span><button data-remove id="remove-${index}">Remove</button></li>`).join('')}</ul></section>`;
  const root = document.getElementById('root')!;
  return { root, item: (index: number) => document.getElementById(`item-${index}`)!, remove: (index: number) => document.getElementById(`remove-${index}`)!, options: { item: ':scope > ul > li', control: '[data-remove]', fallback: root } };
};

describe('prepareRemovalFocus', () => {
  it('[REMOVAL-FOCUS-01] hands focus to the next item, then the previous one, then the fallback', () => {
    const { root, item, remove, options } = list();
    remove(1).focus();
    let restore = prepareRemovalFocus(root, remove(1), options);
    item(1).remove(); restore();
    expect(document.activeElement).toBe(remove(2));
    restore = prepareRemovalFocus(root, remove(2), options);
    item(2).remove(); restore();
    expect(document.activeElement).toBe(remove(0));
    restore = prepareRemovalFocus(root, remove(0), options);
    item(0).remove(); restore(); restore();
    expect(document.activeElement).toBe(root);
  });
  it('[REMOVAL-FOCUS-02] does nothing when focus was elsewhere, when the control stays, or when focus moved before the call', () => {
    const { root, item, remove, options } = list();
    document.getElementById('elsewhere')!.focus();
    const idle = prepareRemovalFocus(root, remove(1), options);
    item(1).remove(); idle();
    expect(document.activeElement).toBe(document.getElementById('elsewhere'));
    remove(0).focus();
    const kept = prepareRemovalFocus(root, remove(0), options); kept();
    expect(document.activeElement).toBe(remove(0));
    const moved = prepareRemovalFocus(root, remove(0), options);
    item(0).remove(); document.getElementById('elsewhere')!.focus(); moved();
    expect(document.activeElement).toBe(document.getElementById('elsewhere'));
  });
  it('[REMOVAL-FOCUS-03] skips disabled, aria-disabled, hidden and inert candidates', () => {
    const { root, item, remove, options } = list(5);
    (remove(2) as HTMLButtonElement).disabled = true; remove(3).setAttribute('aria-disabled', 'true'); item(4).hidden = true; item(0).setAttribute('inert', '');
    remove(1).focus();
    const restore = prepareRemovalFocus(root, remove(1), options);
    item(1).remove(); restore();
    expect(document.activeElement).toBe(root);
  });
  it('[REMOVAL-FOCUS-04] takes over when the control stays but becomes unavailable, and leaves focus alone without a fallback', () => {
    const { root, item, remove, options } = list(2);
    remove(0).focus();
    let restore = prepareRemovalFocus(root, remove(0), options);
    (remove(0) as HTMLButtonElement).disabled = true; remove(0).blur(); restore();
    expect(document.activeElement).toBe(remove(1));
    restore = prepareRemovalFocus(root, remove(1), { item: options.item, control: options.control });
    item(1).remove(); item(0).remove();
    expect(() => restore()).not.toThrow();
    expect(document.activeElement).toBe(document.body);
  });
  it('[REMOVAL-FOCUS-05] works for sibling chips selected from their parent and for nested lists, and never throws', () => {
    document.body.innerHTML = '<div id="chips"><span class="hw-chip">One<button>x</button></span><span class="hw-chip">Two<button>x</button></span></div><ul id="outer"><li>Outer<ul><li><button id="a">a</button></li><li><button id="b">b</button></li></ul><button id="outer-remove">x</button></li></ul>';
    const chips = document.getElementById('chips')!; const [first, second] = Array.from(chips.querySelectorAll('button'));
    second!.focus();
    const restore = prepareRemovalFocus(chips, second!, { item: ':scope > .hw-chip', control: ':scope > button' });
    second!.parentElement!.remove(); restore();
    expect(document.activeElement).toBe(first);
    const outer = document.getElementById('outer')!; const a = document.getElementById('a')!; const b = document.getElementById('b')!;
    a.focus();
    const nested = prepareRemovalFocus(outer, a, { item: 'li', control: 'button' });
    a.parentElement!.remove(); nested();
    expect(document.activeElement).toBe(b);
    b.focus();
    expect(() => prepareRemovalFocus(outer, b, { item: '::invalid(', control: 'button' })()).not.toThrow();
    expect(document.activeElement).toBe(b);
  });
});

describe('prepareRemovalFocus after a click in Safari', () => {
  it('[REMOVAL-FOCUS-08] a button that did not take the focus takes it at the press, unless another control has it', () => {
    const { root, item, remove, options } = list();
    // The focus is nowhere, or on what surrounds the button.
    let restore = prepareRemovalFocus(root, remove(0), options); expect(document.activeElement).toBe(remove(0));
    item(0).remove(); restore(); expect(document.activeElement).toBe(remove(1));
    root.focus(); restore = prepareRemovalFocus(root, remove(1), options); item(1).remove(); restore(); expect(document.activeElement).toBe(remove(2));
    document.getElementById('elsewhere')!.focus(); prepareRemovalFocus(root, remove(2), options)(); expect(document.activeElement).toBe(document.getElementById('elsewhere'));
  });
});

describe('prepareRemovalFocus over several renders', () => {
  it('[REMOVAL-FOCUS-06] waits while the control keeps its focus, and gives up once focus has left it', () => {
    const { root, item, remove, options } = list();
    remove(0).focus();
    const late = prepareRemovalFocus(root, remove(0), options); late(); late();
    item(0).remove(); late();
    expect(document.activeElement).toBe(remove(1));
    const left = prepareRemovalFocus(root, remove(1), options); document.getElementById('elsewhere')!.focus(); left();
    document.getElementById('elsewhere')!.blur(); item(1).remove(); left();
    expect(document.activeElement).toBe(document.body);
  });
});

describe('prepareRemovalFocus and a dialog that asks first', () => {
  /** The first of three items was activated, and the dialog that asks for confirmation holds focus. */
  const confirming = (dialog = '<dialog open><button id="confirm">Remove it</button></dialog>') => {
    const { root, item, remove, options } = list(); document.body.insertAdjacentHTML('beforeend', dialog);
    remove(0).focus(); const restore = prepareRemovalFocus(root, remove(0), options); document.getElementById('confirm')!.focus(); restore();
    const asking = document.querySelector<HTMLDialogElement>('dialog')!;
    return { root, restore, options, remove: () => { item(0).remove(); restore(); }, hide: () => { asking.open = false; }, closed: () => { asking.dispatchEvent(new Event('close')); }, focused: () => document.activeElement!.id };
  };
  it('[REMOVAL-FOCUS-07] focus stays in the open dialog and moves to the next item once the dialog has closed', () => {
    const { restore, remove, hide, closed, focused } = confirming();
    remove(); restore(); expect(focused()).toBe('confirm');
    hide(); restore(); closed(); expect(focused()).toBe('remove-1');
    document.getElementById('elsewhere')!.focus(); restore(); closed(); expect(focused()).toBe('elsewhere');
  });
  it('[REMOVAL-FOCUS-07] a closed dialog that still holds focus, and one that the application takes away, give way', () => {
    const closing = confirming(); closing.hide(); closing.remove(); expect(closing.focused()).toBe('remove-1');
    const leaving = confirming(); leaving.remove(); document.querySelector('dialog')!.remove(); leaving.restore(); expect(leaving.focused()).toBe('remove-1');
  });
  it('[REMOVAL-FOCUS-07] a dialog that was cancelled gives focus back, and a removal after that still finds its place', () => {
    const { restore, remove, hide, closed, focused } = confirming();
    hide(); document.getElementById('remove-0')!.focus(); closed(); restore(); expect(focused()).toBe('remove-0'); remove(); expect(focused()).toBe('remove-1');
  });
  it('[REMOVAL-FOCUS-07] focus that the application placed elsewhere stays there, also in a dialog of its own', () => {
    const { remove, hide, closed, focused } = confirming();
    remove(); hide(); document.getElementById('elsewhere')!.focus(); closed(); expect(focused()).toBe('elsewhere');
    const own = confirming('<div role="dialog"><button id="confirm">Remove it</button></div>'); own.remove(); expect(own.focused()).toBe('confirm');
  });
  it('[REMOVAL-FOCUS-07] a list inside a dialog does not wait for that dialog', () => {
    const { root, item, remove, options } = list(2); const dialog = document.createElement('dialog'); dialog.open = true; document.body.append(dialog); dialog.append(root);
    remove(0).focus(); const restore = prepareRemovalFocus(root, remove(0), options); item(0).remove(); restore(); expect(document.activeElement).toBe(remove(1));
  });
});
