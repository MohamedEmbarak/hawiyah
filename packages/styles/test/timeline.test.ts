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
});
