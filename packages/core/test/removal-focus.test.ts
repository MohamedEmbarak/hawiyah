import { afterEach, describe, expect, it } from 'vitest';
import { prepareRemovalFocus } from '../src/index.js';
import { focusAfterRemoval } from '../src/internal.js';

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

describe('the fallback of prepareRemovalFocus', () => {
  it('[REMOVAL-FOCUS-08] can be a heading, which takes the focus for once, or a function that is asked when the item has gone; the result says when nothing is left to do', () => {
    const { root, item, remove, options } = list(1), heading = document.createElement('h2'); root.before(heading); let asked = 0;
    for (const fallback of [heading, () => { asked++; return heading; }]) {
      root.querySelector('ul')!.append(item(0) ?? Object.assign(document.createElement('li'), { id: 'item-0', innerHTML: '<button data-remove id="remove-0">Remove</button>' }));
      remove(0).focus(); const restore = prepareRemovalFocus(root, remove(0), { ...options, fallback }); expect([restore(), asked]).toEqual([false, 0]);
      item(0).remove(); expect([restore(), restore()]).toEqual([true, true]); expect(document.activeElement).toBe(heading); expect(heading.tabIndex).toBe(-1);
      heading.blur(); expect(heading.hasAttribute('tabindex')).toBe(false);
    }
    expect(asked).toBe(1); expect(prepareRemovalFocus(root, root, options)()).toBe(true);
  });
});

describe('focusAfterRemoval', () => {
  const settled = () => new Promise(done => setTimeout(done, 0)), get = (id: string) => document.getElementById(id)!;
  /** A message with an action and a close button. A click reports to the helper first, as in the adapters. */
  const show = (target: Parameters<typeof focusAfterRemoval>[2] = () => get('target'), around = 'div') => {
    document.body.innerHTML = `<h2 id="target">Requests</h2><${around} id="around"><div id="message"><span id="text">Saved</span><button id="action">Undo</button><button id="close"><span id="icon"></span></button></div></${around}><button id="next">Next</button>`;
    get('message').addEventListener('click', event => focusAfterRemoval(get('message'), event, target), true); return get('message');
  };
  it('[REMOVAL-FOCUS-09] the focus goes to the target when the message has gone, at once or later, removed or hidden, alone or with what is around it', async () => {
    const ways: ((message: HTMLElement) => void)[] = [message => message.remove(), message => { message.hidden = true; }, message => { message.inert = true; message.setAttribute('inert', ''); }, message => message.parentElement!.remove()];
    for (const leave of ways) for (const later of [false, true]) {
      const message = show(); get('close').focus(); get('close').click();
      if (later) { message.append('Still here'); await settled(); expect(document.activeElement).toBe(get('close')); }
      leave(message); get('close')?.blur(); await settled(); expect(document.activeElement).toBe(get('target'));
    }
  });
  it('[REMOVAL-FOCUS-10] a press without the focus counts, as in Safari, on the button or on what is drawn in it, but not one on the text or outside', async () => {
    for (const [pressed, expected] of [['close', 'target'], ['icon', 'target'], ['action', 'target'], ['text', '']] as const) {
      const message = show(); expect(document.activeElement).toBe(document.body); get(pressed).click(); message.remove(); await settled(); expect((document.activeElement as HTMLElement).id, pressed).toBe(expected);
    }
    const message = show(undefined, 'main'); get('around').tabIndex = -1; get('around').focus(); get('close').click(); message.remove(); await settled(); expect(document.activeElement).toBe(get('target'));
  });
  it('[REMOVAL-FOCUS-11] a reader who has moved on stays there, and so does the focus while the message stays or when there is no target', async () => {
    let message = show(); get('close').focus(); get('close').click(); get('next').focus(); message.remove(); await settled(); expect(document.activeElement).toBe(get('next'));
    message = show(); get('close').focus(); get('close').click(); get('next').focus(); message.append('Again'); await settled(); get('next').blur(); message.remove(); await settled(); expect(document.activeElement).toBe(document.body);
    message = show(() => null); get('close').focus(); get('close').click(); message.remove(); await settled(); expect(document.activeElement).toBe(document.body);
  });
  it('[REMOVAL-FOCUS-12] after a question in a dialog the focus goes to the target when the dialog has closed', async () => {
    const message = show(); get('close').focus(); get('close').click(); document.body.insertAdjacentHTML('beforeend', '<dialog open><button id="confirm">Close it</button></dialog>'); get('confirm').focus();
    message.remove(); await settled(); expect(document.activeElement).toBe(get('confirm'));
    const dialog = document.querySelector('dialog')!; dialog.open = false; dialog.dispatchEvent(new Event('close')); expect(document.activeElement).toBe(get('target'));
  });
  it('[REMOVAL-FOCUS-13] only the last press is followed', async () => {
    const asked: string[] = [], message = show(() => { asked.push('asked'); return get('target'); });
    for (const id of ['action', 'action', 'close']) { get(id).focus(); get(id).click(); }
    message.remove(); await settled(); expect(asked).toEqual(['asked']); expect(document.activeElement).toBe(get('target'));
  });
});
