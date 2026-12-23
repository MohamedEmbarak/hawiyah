import { afterEach, describe, expect, it } from 'vitest';
import { palette } from './look';

const palettes = ([['dga', 'light'], ['dga', 'dark'], ['hawiyah', 'light'], ['hawiyah', 'dark']] as const).map(([theme, mode]) => palette(theme, mode));
afterEach(() => { document.body.replaceChildren(); });

describe.each(palettes.map(look => [look.name, look] as const))('%s', (_, look) => {
  it('[TIMELINE-08] each state has a marker of its own shape that stands out from the page by 3:1', () => {
    document.body.innerHTML = '<ol class="hw-timeline"><li data-state="complete"></li><li data-state="current" aria-current="step"></li><li data-state="upcoming"></li></ol>';
    const [complete, current, upcoming] = [...document.querySelectorAll('li')].map(item => (property: string) => look.style(item, property, '::before'));
    const [disc, ring, dot] = [complete!('background-color'), current!('border-color'), upcoming!('background-color')];
    for (const [name, color] of Object.entries({ disc, ring, dot })) expect(look.ratio(color), `${name} ${color}`).toBeGreaterThanOrEqual(3);
    // A disc with a check mark, a ring with an empty middle, and a small dot: the difference is not the colour.
    expect(complete!('mask')).toContain('tick-02.svg'); expect(current!('mask')).toBe(''); expect(upcoming!('mask')).toBe('');
    expect(current!('background-color')).toBe(look.token('color-surface')); expect([complete, current, upcoming].map(marker => marker!('inline-size'))).toEqual(['1.125rem', '1.125rem', '0.625rem']);
  });
  it('[TIMELINE-13] the marker of each tone stands out from the page by 3:1, and an icon in it from its own ground', () => {
    const tones = ['neutral', 'primary', 'info', 'success', 'warning', 'danger'], entries = (state: string) => tones.map(tone => `<li data-state="${state}"><span class="hw-timeline-marker" data-tone="${tone}"></span></li>`).join('');
    document.body.innerHTML = `<ol class="hw-timeline" id="plain">${entries('complete')}${entries('current')}${entries('')}</ol><ol class="hw-timeline" id="icons" data-markers="icon">${entries('complete')}<li><span class="hw-timeline-marker"></span></li><li data-state="upcoming"><span class="hw-timeline-marker"></span></li><li data-state="complete"><span class="hw-timeline-marker"></span></li><li data-state="current"><span class="hw-timeline-marker"></span></li></ol>`;
    for (const marker of document.querySelectorAll('#plain .hw-timeline-marker')) { const state = marker.parentElement!.dataset.state, name = `${state} ${marker.getAttribute('data-tone')}`, color = look.style(marker, state === 'current' ? 'border-color' : 'background-color'); expect(look.ratio(color), `${name} ${color}`).toBeGreaterThanOrEqual(3); }
    for (const marker of document.querySelectorAll('#icons .hw-timeline-marker')) { const color = look.style(marker, 'color'), ground = look.style(marker, 'background-color'); expect(look.ratio(color, ground), `${marker.outerHTML}: ${color} on ${ground}`).toBeGreaterThanOrEqual(3); }
    // A check mark says that all is well, so an entry with a warning or an error shows the disc alone.
    expect([...document.querySelectorAll('#plain [data-state=complete] > .hw-timeline-marker')].map(marker => look.style(marker, 'mask').includes('tick-02.svg'))).toEqual([true, true, true, true, false, false]);
  });
});
