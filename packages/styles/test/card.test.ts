import { afterEach, describe, expect, it } from 'vitest';
import { cascade, sheet } from './cascade.js';
import { palette } from './look.js';

afterEach(() => { document.body.replaceChildren(); });
const palettes = (['dga', 'hawiyah'] as const).flatMap(theme => (['light', 'dark'] as const).map(mode => palette(theme, mode)));
const one = (selector: string) => document.querySelector(selector)!;
/** A card with every part, in one state: `root` and `link` are the attributes of the card and of its link. */
function card(root = '', link = '', extra = '') {
  document.body.innerHTML = `<article class="hw-card hw-card-action" ${root}><div class="hw-card-media"><img></div><header class="hw-card-header" data-orientation="vertical" data-actions="true"><span class="hw-icon-background hw-card-icon" data-variant="featured" data-size="lg" data-tone="primary" data-style="light"><span class="hw-icon"></span></span>
    <h3 class="hw-card-title"><a class="hw-card-link" ${link}>Title</a></h3><div class="hw-card-description">Text</div><p class="hw-card-reason">Why</p><div class="hw-card-actions"><button class="hw-button" ${extra}></button></div></header><footer class="hw-card-footer"></footer></article>`;
}

describe.each(palettes.map(look => [look.name, look] as const))('the look of a card, %s', (_, look) => {
  const at = (selector: string, property: string, pseudo?: string) => look.style(one(selector), property, pseudo), fill = () => at('.hw-card', 'background-color'), edge = () => Number.parseFloat(at('.hw-card', 'border-width'));

  it('[card-look-disabled] a card that cannot be used says so in its text too, keeps the width of its edge and still says why', () => {
    for (const root of ['', 'data-variant="outlined"']) {
      card(root); const width = edge(), usable = fill(); expect(width).toBeGreaterThan(0);
      card(`${root} data-disabled="true"`); expect(fill()).toBe(look.token('color-disabled')); expect(fill()).not.toBe(usable);
      for (const part of ['.hw-card-title', '.hw-card-link', '.hw-card-description', '.hw-card-icon']) expect(at(part, 'color'), part).toBe(look.token('color-on-disabled'));
      expect(at('.hw-card-link', 'background-color', '::before')).toBe(look.token('color-on-disabled')); expect(edge()).toBe(width);
      expect(at('.hw-card', 'border-color')).toBe(root ? look.token('color-border') : 'transparent'); expect(at('.hw-card', 'box-shadow')).toBe('none');
      expect(look.ratio(at('.hw-card-reason', 'color'), fill())).toBeGreaterThanOrEqual(4.5);
      // Neither the pointer nor a press changes it.
      for (const state of ['hover', 'active']) { card(`${root} data-disabled="true" data-is="${state}"`); expect([fill(), at('.hw-card', 'border-color'), at('.hw-card-title', 'color')], state).toEqual([look.token('color-disabled'), root ? look.token('color-border') : 'transparent', look.token('color-on-disabled')]); }
    }
  });

  it('[card-look-hover] the pointer lifts the card and colours its title; an outlined card gets a stronger edge instead', () => {
    card(); const rest = [fill(), at('.hw-card', 'box-shadow'), at('.hw-card-title', 'color')];
    card('data-is="hover"'); expect([fill(), at('.hw-card', 'box-shadow')]).toEqual([look.token('color-card-hover'), look.token('shadow-lg')]); expect(at('.hw-card-title', 'color')).not.toBe(rest[2]); expect(look.ratio(at('.hw-card-title', 'color'), fill())).toBeGreaterThanOrEqual(4.5);
    card('data-variant="outlined" data-is="hover"'); expect([at('.hw-card', 'border-color'), at('.hw-card', 'box-shadow')]).toEqual([look.token('color-border-strong'), 'none']);
    card('data-is="hover active"', 'data-is="active"'); expect([fill(), at('.hw-card', 'box-shadow')]).toEqual([look.token('color-surface-hover'), look.token('shadow-sm')]); expect(look.ratio(at('.hw-card-title', 'color'), fill())).toBeGreaterThanOrEqual(4.5);
    // The press of another control in the card is not one of the card.
    card('data-is="hover active"', '', 'data-is="active"'); expect([fill(), at('.hw-card', 'box-shadow')]).toEqual([look.token('color-card-hover'), look.token('shadow-lg')]);
  });

  it('[card-look-focus] the ring goes around the card and leaves its fill alone', () => {
    card(); const rest = fill(); card('', 'data-is="focus-visible"');
    expect(fill()).toBe(rest); expect(at('.hw-card-link', 'outline-style')).toBe('none');
    expect([at('.hw-card-link', 'outline-width', '::after'), at('.hw-card-link', 'outline-color', '::after'), at('.hw-card-link', 'outline-offset', '::after')]).toEqual([look.token('focus-width'), look.token('color-focus-contrast'), look.token('focus-offset')]);
  });

  it('[card-look-sign] the arrow of a title that leads somewhere can be told from the card', () => {
    card(); expect(at('.hw-card-link', 'background-color', '::before')).toBe(look.token('color-link')); expect(look.ratio(at('.hw-card-link', 'background-color', '::before'), fill())).toBeGreaterThanOrEqual(3);
  });

  it('[card-look-icon] the tile of the icon keeps its size, and the icon can be told from it in every tone and style, also under the pointer', () => {
    for (const [size, width] of [['md', '2.5rem'], ['lg', '3rem'], ['xl', '3.5rem']] as const) { card(); one('.hw-card-icon').setAttribute('data-size', size); expect([at('.hw-card-icon', 'flex'), at('.hw-card-icon', 'inline-size'), at('.hw-card-icon', 'min-inline-size')], size).toEqual(['none', width, width]); }
    for (const state of ['', 'data-is="hover"']) for (const tone of ['primary', 'neutral', 'info', 'success', 'warning', 'danger']) for (const style of ['light', 'outline', 'dark']) {
      card(state); one('.hw-card-icon').setAttribute('data-tone', tone); one('.hw-card-icon').setAttribute('data-style', style);
      const tile = at('.hw-card-icon', 'background-color'); expect(look.ratio(at('.hw-card-icon', 'color'), tile === 'transparent' ? fill() : tile), `${tone} ${style} ${state}`).toBeGreaterThanOrEqual(3);
    }
  });
});

describe.each(palettes.map(look => [look.name, look] as const))('the look of a service card, %s', (_, look) => {
  const at = (selector: string, property: string) => look.style(one(selector), property), fill = () => at('.hw-card', 'background-color');
  /** The card of a service with a category and one fact, in one variant and one state. */
  const service = (variant = '', state = '') => { document.body.innerHTML = `<article class="hw-card hw-card-action hw-service-card" ${variant && `data-variant="${variant}"`} ${state}><header class="hw-card-header"><div class="hw-icon-background hw-card-icon hw-service-card-icon" data-variant="featured" data-size="lg" data-tone="primary" data-style="light"><span class="hw-icon"></span></div><div><span class="hw-badge" data-tone="neutral">Housing</span><h3 class="hw-card-title">Permit</h3></div></header>
    <div class="hw-card-body"><p>Text</p><dl class="hw-description-list"><div><dt>Fee</dt><dd>None</dd></div></dl></div><footer class="hw-card-footer"><a class="hw-link hw-card-link" href="#permit">Start</a></footer></article>`; };

  it('[service-look-featured] a featured service stands out by its fill and not by a frame, and all of it can be read', () => {
    service(); const rest = [fill(), at('.hw-card', 'border-width')];
    for (const state of ['', 'data-is="hover"']) {
      service('featured', state); expect([fill(), at('.hw-card', 'border-color')], state).toEqual([look.token('color-primary-subtle-hover'), 'transparent']); expect(fill()).not.toBe(rest[0]); expect(at('.hw-card', 'border-width')).toBe(rest[1]);
      // The tile is the plain fill of a card, so that it is still a tile.
      expect(at('.hw-card-icon', 'background-color')).toBe(look.token('color-card')); expect(look.ratio(at('.hw-card-icon', 'color'), at('.hw-card-icon', 'background-color'))).toBeGreaterThanOrEqual(3);
      for (const part of ['.hw-card-title', 'p', 'dt', 'dd', '.hw-card-link']) expect(look.ratio(at(part, 'color'), fill()), `${part} ${state}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('[service-look-text] title and text have the size and the colour that they have in a card', () => {
    service(); const own = ['.hw-card-title', 'p'].map(part => ['font-size', 'font-weight', 'line-height', 'color'].map(property => at(part, property)));
    document.body.innerHTML = '<article class="hw-card"><header class="hw-card-header" data-orientation="vertical"><h3 class="hw-card-title">Permit</h3><div class="hw-card-description">Text</div></header></article>';
    expect(own[0]).toEqual(['font-size', 'font-weight', 'line-height', 'color'].map(property => at('.hw-card-title', property)));
    expect([own[1]![0], own[1]![2], own[1]![3]]).toEqual(['font-size', 'line-height', 'color'].map(property => at('.hw-card-description', property)));
  });
});

describe('the sheet of a card', () => {
  it('[card-hidden] what the search of the browser may open is not taken away; everything else that is hidden is', () => {
    document.body.innerHTML = '<div class="hw-card-details" hidden="until-found"></div><div class="hw-card-details" hidden=""></div>';
    expect([...document.querySelectorAll('.hw-card-details')].map(region => cascade(sheet('foundations.css'), region, 'display'))).toEqual([undefined, 'none !important']);
    document.body.innerHTML = '<p hidden="until-found"></p><p hidden></p>'; expect([...document.querySelectorAll('p')].map(region => cascade(sheet('reset.css'), region, 'display'))).toEqual([undefined, 'none !important']);
  });

  it('[card-clip] a card never cuts what stands in it', () => { expect(sheet('card.css')).not.toMatch(/overflow(?:-[xy])?:\s*(?:hidden|clip|auto)/u); });

  it('[card-foot] the foot stands at the lower edge of the card, also beside a picture', () => {
    document.body.innerHTML = '<article class="hw-card"><footer class="hw-card-footer"></footer></article><article class="hw-card"><div class="hw-card-content"><footer class="hw-card-footer"></footer></div></article>';
    expect([...document.querySelectorAll('footer')].map(foot => cascade(sheet('card.css'), foot, 'margin-block-start'))).toEqual(['auto', 'auto']);
  });
});
