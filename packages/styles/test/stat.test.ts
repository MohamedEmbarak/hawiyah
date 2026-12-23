import { afterEach, describe, expect, it } from 'vitest';
import { palette } from './look';

const palettes = ([['dga', 'light'], ['dga', 'dark'], ['hawiyah', 'light'], ['hawiyah', 'dark']] as const).map(([theme, mode]) => palette(theme, mode));
const show = (html: string) => { document.body.innerHTML = html; return (selector: string) => document.querySelector(selector)!; };
afterEach(() => { document.body.replaceChildren(); });

it('[STAT-10] the number is the strongest line, and what belongs together is close', () => {
  const [look] = palettes, find = show('<div class="hw-stat"><span class="hw-stat-label">Requests</span><strong class="hw-stat-value"><bdi>1,240</bdi> <span class="hw-stat-unit">days</span></strong><span class="hw-stat-trend">12%</span></div>');
  const read = (selector: string, ...properties: string[]) => properties.map(property => look!.style(find(selector), property));
  expect(read('.hw-stat', 'padding', 'gap', 'align-content')).toEqual(['1rem', '0.25rem', 'start']); expect(read('.hw-stat-value', 'font-weight', 'line-height')).toEqual(['700', '1.2667']);
  expect(read('.hw-stat-unit', 'font-weight', 'font-size')).toEqual(['400', '1rem']); expect(read('.hw-stat-trend', 'margin-block-start', 'font-weight')).toEqual(['0.25rem', '500']);
});

describe.each(palettes.map(look => [look.name, look] as const))('%s', (_, look) => {
  it('[STAT-11] the unit and the trend are readable beside every figure', () => {
    const find = show(`<div class="hw-stat" data-tone="danger"><strong class="hw-stat-value">4 <span class="hw-stat-unit">days</span></strong>${['', 'success', 'danger'].map(tone => `<span class="hw-stat-trend" id="${tone || 'plain'}" data-tone="${tone}" data-direction="up">12%</span>`).join('')}</div>`), ground = look.style(find('.hw-stat'), 'background-color');
    for (const selector of ['.hw-stat-value', '.hw-stat-unit', '#plain', '#success', '#danger']) expect(look.ratio(look.style(find(selector), 'color'), ground), selector).toBeGreaterThanOrEqual(4.5);
  });
});
