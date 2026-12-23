import { afterEach, describe, expect, it, vi } from 'vitest';
import { bindFragmentLink } from '../src/fragment-link.js';
import { reveal, whenRevealed } from '../src/reveal.js';

afterEach(() => { document.body.replaceChildren(); vi.restoreAllMocks(); });
const byId = <T extends HTMLElement = HTMLDetailsElement>(id: string) => document.getElementById(id) as T;
const nested = '<details id="outer"><summary>Outer</summary><details id="inner"><summary>Inner</summary><h2 id="fees">Fees</h2></details></details>';
/** The frames that wait, run by hand. */
function frames() { const waiting: FrameRequestCallback[] = []; vi.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => waiting.push(callback)); return { waiting, run() { for (const callback of waiting.splice(0)) callback(0); } }; }
/** An owner that cancels the press and writes the state when it renders, as a framework does. */
function owned(details: HTMLDetailsElement, asked = vi.fn()) {
  const summary = details.querySelector('summary')!; summary.setAttribute('aria-expanded', 'false');
  summary.addEventListener('click', event => { event.preventDefault(); asked(); });
  return { asked, render() { summary.setAttribute('aria-expanded', 'true'); details.open = true; } };
}

describe('[acc-find] reveal', () => {
  it('opens what hides an element through the summaries, the outermost first, and once', () => {
    document.body.innerHTML = nested; const pressed: string[] = []; document.body.addEventListener('click', event => pressed.push((event.target as Element).textContent!));
    expect(reveal(byId('fees'))).toBe(false); expect(pressed).toEqual(['Outer', 'Inner']); expect([byId('outer').open, byId('inner').open]).toEqual([true, true]);
    reveal(byId('fees')); expect(pressed).toHaveLength(2);
  });
  it('leaves a section alone when its own title is wanted', () => {
    document.body.innerHTML = nested; reveal(byId('inner').querySelector('summary')!); expect([byId('outer').open, byId('inner').open]).toEqual([true, false]);
  });
  it('stops at a section that the reader may not open', () => {
    document.body.innerHTML = nested; byId('outer').querySelector('summary')!.setAttribute('aria-disabled', 'true');
    expect(reveal(byId('fees'))).toBe(false); expect([byId('outer').open, byId('inner').open]).toEqual([false, false]);
  });
  it('waits for an owner that answers when it renders, and opens a section again that still folds', () => {
    document.body.innerHTML = nested; const { asked } = owned(byId('outer'));
    expect(reveal(byId('fees'))).toBe(true); expect(asked).toHaveBeenCalledTimes(1); expect(byId('outer').open).toBe(true);
    // The element is open until the motion has ended; only its summary says that it closes.
    expect(reveal(byId('fees'))).toBe(true); expect(asked).toHaveBeenCalledTimes(2);
  });
  it('ends the motion of the opened section and of one that closes beside it, not of others', () => {
    document.body.innerHTML = `<div>${nested}<details id="peer" open><summary>Peer</summary></details></div><details id="other" open><summary>Other</summary></details>`; const ended: string[] = [];
    for (const id of ['outer', 'inner', 'peer', 'other']) byId(id).getAnimations = () => [{ finish: () => { ended.push(id); } }] as unknown as Animation[];
    reveal(byId('fees')); expect(ended).toEqual(['outer', 'peer', 'inner']);
  });
});

describe('[acc-find] whenRevealed', () => {
  it('acts at once where nothing hides the element or the browser opened it', () => {
    document.body.innerHTML = `<p id="seen">Seen</p>${nested}`; const { waiting } = frames(), action = vi.fn();
    whenRevealed(byId('seen'), action); whenRevealed(byId('fees'), action); expect(action).toHaveBeenCalledTimes(2); expect(waiting).toEqual([]);
  });
  it('acts in the next frame while an owner renders, and ends the motion that has begun by then', () => {
    document.body.innerHTML = nested; const clock = frames(), owner = owned(byId('outer')), order: string[] = [];
    whenRevealed(byId('fees'), () => order.push('action')); expect(order).toEqual([]);
    owner.render(); byId('outer').getAnimations = () => [{ finish: () => { order.push('ended'); } }] as unknown as Animation[];
    clock.run(); expect(order).toEqual(['ended', 'action']);
  });
  it('waits while the content of an open section is inert, not for a part of the page that is', () => {
    document.body.innerHTML = '<details open><summary>More</summary><div inert><p id="in">Text</p></div></details><div inert><p id="out">Text</p></div>'; const clock = frames(), action = vi.fn();
    whenRevealed(byId('out'), action); expect(action).toHaveBeenCalledTimes(1);
    whenRevealed(byId('in'), action); expect(action).toHaveBeenCalledTimes(1); clock.run(); expect(action).toHaveBeenCalledTimes(2);
  });
});

it('[acc-find] a link of the page opens the section around its target before it scrolls and moves the focus, and is handled at once', () => {
  document.body.innerHTML = `<a href="#fees">Fees</a>${nested}`; const clock = frames(), seen: boolean[] = [], target = byId<HTMLElement>('fees'); target.scrollIntoView = () => { seen.push(byId('inner').open); };
  const link = bindFragmentLink(document.querySelector('a')!); expect(link.activate()).toBe(true); expect(seen).toEqual([true]); expect(document.activeElement).toBe(target);
  byId('outer').open = byId('inner').open = false; target.blur(); const owner = owned(byId('outer'));
  expect(link.activate()).toBe(true); expect(document.activeElement).toBe(document.body); owner.render(); clock.run(); expect(document.activeElement).toBe(target);
  // A link that went away in between moves nothing.
  target.blur(); byId('outer').querySelector('summary')!.setAttribute('aria-expanded', 'false'); link.activate(); link.destroy(); clock.run(); expect(document.activeElement).toBe(document.body);
});
