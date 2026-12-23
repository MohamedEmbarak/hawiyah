import { createThemeVariables, type ColorMode, type Theme } from '../../tokens/src/index';
import { list, sheet, sheets, specificity } from './cascade';

/* The look that the stylesheets give to a control in one palette, computed from the sheets and the token source. jsdom
   resolves neither specificity nor custom properties, so this file does: the branch of the theme, light-dark(), the
   shorthands of border, outline and background, and var() with inheritance. A state of the pointer or of the focus is an
   attribute in the fixture, data-is="hover", because jsdom has no pointer. */

interface Selector { text: string; pseudo: string; weight: number; /** The groups of classes of which the document must hold one each, a quick test before the slow one of jsdom. */ needs: string[][] }
interface Rule { query: string; selectors: Selector[]; body: Map<string, string> }
type Channels = [number, number, number];
/** Stands for a var() without a value and without a fallback. */
const missing = '\0';

/** Text with balanced parentheses, four levels deep. */
const inner = [1, 2, 3, 4].reduce(text => String.raw`(?:[^()]|\(${text}*\))`, '[^()]') + '*';
const calls = (name: string) => new RegExp(String.raw`${name}\((${inner})\)`, 'g');
const states = /(?<!forced-colors):(hover|active|focus-visible|focus-within|focus|user-invalid|autofill|-webkit-autofill)(?![\w-])/g;
const source = sheets.map(sheet).join('\n').replace(states, '[data-is~=$1]');

/** The parts of a value, separated by spaces outside parentheses. */
const words = (value: string) => list(value.replaceAll(',', '\0').replace(/\s+/g, ',')).map(part => part.replaceAll(',', ' ').replaceAll('\0', ','));
function longhands(property: string, value: string): [string, string][] {
  if (property === 'background') return [['background-color', value === 'none' || words(value).length > 1 ? 'transparent' : value]];
  if (property !== 'border' && property !== 'outline') return [[property, value]];
  const [width, style = 'none', color = 'currentColor'] = words(value);
  return [[`${property}-width`, width!], [`${property}-style`, style], [`${property}-color`, color]];
}
const names = (text: string) => [...text.matchAll(/\.([a-z][\w-]*)/g)].map(match => match[1]!);
/** A class that a selector excludes is none that the document must hold. */
const excluded = new RegExp(String.raw`:not\(${inner}\)`, 'g');
function needs(selector: string): string[][] {
  const groups: string[][] = [];
  const outer = selector.replace(new RegExp(String.raw`:([\w-]+)\((${inner})\)`, 'g'), (_, name: string, argument: string) => {
    const parts = list(argument).map(part => names(part.replace(excluded, ''))); if ((name === 'is' || name === 'where') && parts.every(part => part.length)) groups.push(parts.map(part => part[0]!));
    return '';
  });
  return [...groups, ...names(outer).map(name => [name])];
}
function parse(css: string, query = ''): Rule[] {
  const rules: Rule[] = [];
  for (let at = 0, open = css.indexOf('{'); open >= 0; open = css.indexOf('{', at)) {
    const prelude = css.slice(at, open).split(';').pop()!.trim(); let end = open + 1;
    for (let depth = 1; depth; end++) depth += css[end] === '{' ? 1 : css[end] === '}' ? -1 : 0;
    const body = css.slice(open + 1, end - 1); at = end;
    // A browser of today that is not Firefox: it knows light-dark(), :user-invalid and :has().
    if (prelude.startsWith('@supports')) { if (!/^@supports not (?:\(color|selector)/.test(prelude)) rules.push(...parse(body, query)); }
    else if (prelude.startsWith('@media')) rules.push(...parse(body, prelude.slice(6).trim().replace(/:\s*/g, ': ')));
    else if (!prelude.startsWith('@')) {
      const lines = body.replace(/[^;{}]*\{[^{}]*\}/g, '').split(';').map(line => line.split(/:([\s\S]*)/)).filter(line => line.length > 1);
      const selectors = list(prelude).map(selector => { const pseudo = /::[\w-]+$/.exec(selector)?.[0] ?? ''; return { text: selector.slice(0, selector.length - pseudo.length), pseudo, weight: specificity(selector), needs: needs(selector) }; });
      rules.push({ query, selectors, body: new Map(lines.flatMap(([property, value]) => longhands(property!.trim(), value!.trim()))) });
    }
  }
  return rules;
}
/** rgb(0 0 0 / .12) as #0000001f, the form in which a colour is measured. */
const hexed = (color: string) => { const [, red, green, blue, alpha] = /^rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)$/.exec(color) ?? []; return red ? `#${[red, green, blue, Number(alpha) * 255].map(value => Math.round(Number(value)).toString(16).padStart(2, '0')).join('')}` : color; };
const channels = (value: string, backdrop: Channels = [1, 1, 1]): Channels => { const color = hexed(value), hex = color.length === 4 ? color.replace(/[\da-f]/gi, '$&$&') : color, alpha = hex.length === 9 ? Number.parseInt(hex.slice(7), 16) / 255 : 1; return [1, 3, 5].map((index, channel) => Number.parseInt(hex.slice(index, index + 2), 16) / 255 * alpha + backdrop[channel]! * (1 - alpha)) as Channels; };
/** color-mix() in sRGB, as the sheets use it: of two opaque colours, with transparent, or 0% of the first, which is the second. */
const mixed = (value: string) => value.replace(new RegExp(String.raw`color-mix\(in srgb, (#[\da-f]+) ([\d.]+)%, (${inner})\)`, 'gi'), (all, first: string, share: string, second: string) => {
  if (Number(share) === 0) return second;
  if (second === 'transparent') return `${first.length === 4 ? first.replace(/[\da-f]/gi, '$&$&') : first}${Math.round(Number(share) * 2.55).toString(16).padStart(2, '0')}`;
  if (!/^#[\da-f]+$/i.test(second)) return all;
  const other = channels(second); return `#${channels(first).map((value, index) => Math.round((value * Number(share) / 100 + other[index]! * (1 - Number(share) / 100)) * 255).toString(16).padStart(2, '0')).join('')}`;
});
const luminance = (rgb: Channels) => rgb.map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4).reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index]!, 0);
/** L, a and b of a colour, where equal distances look alike. */
const lab = (rgb: Channels) => {
  const [r, g, b] = rgb.map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  const [x, y, z] = [(0.4124 * r! + 0.3576 * g! + 0.1805 * b!) / 0.9505, 0.2126 * r! + 0.7152 * g! + 0.0722 * b!, (0.0193 * r! + 0.1192 * g! + 0.9505 * b!) / 1.089].map(value => value > 0.008856 ? Math.cbrt(value) : 7.787 * value + 16 / 116);
  return [116 * y! - 16, 500 * (x! - y!), 200 * (y! - z!)];
};
const inherits = (property: string) => property.startsWith('--') || ['color', 'cursor', 'font-size', 'font-weight', 'line-height'].includes(property);

/** One palette. `media` names the queries that match besides (hover: hover), `brand` the tokens that an application sets. */
export function palette(theme: Theme, mode: ColorMode, media: readonly string[] = [], brand: Record<string, string> = {}) {
  const branch = (css: string, name: 'on' | 'off') => css.replace(new RegExp(String.raw`var\(--hw-dga-${name},?(${inner})\)`, 'g'), (name === 'on') === (theme === 'hawiyah') ? '$1' : '');
  const css = branch(branch(source, 'on'), 'off').replace(calls('light-dark'), (_, pair: string) => list(pair)[mode === 'light' ? 0 : 1]!);
  const rules = new Map<string, { selectors: Selector[]; value: string }[]>();
  for (const { query, selectors, body } of parse(css)) if (['', '(hover: hover)', ...media].includes(query)) for (const [property, value] of body) rules.set(property, [...rules.get(property) ?? [], { selectors, value }]);
  const tokens = createThemeVariables(brand, { theme, mode }) as Record<string, string>;

  /** An element is measured as it was shown first: new markup stands for a new state. */
  const known = new WeakMap<Element, { classes: Set<string>; values: Map<string, string | undefined> }>();
  function declared(element: Element, property: string, pseudo: string): string | undefined {
    const seen = known.get(element) ?? { classes: new Set([...document.querySelectorAll('[class]')].flatMap(({ classList }) => [...classList])), values: new Map<string, string | undefined>() }, { classes, values } = seen, key = property + pseudo;
    known.set(element, seen);
    if (values.has(key)) return values.get(key);
    const { dataset } = document.documentElement;
    if (dataset.hwTheme !== theme || dataset.hwMode !== mode) Object.assign(dataset, { hwTheme: theme, hwMode: mode });
    let value: string | undefined = pseudo ? undefined : (element as HTMLElement).style?.getPropertyValue(property) || undefined, weight = value ? Infinity : -1;
    for (const rule of rules.get(property) ?? []) for (const selector of rule.selectors) if (selector.pseudo === pseudo && selector.weight >= weight && selector.needs.every(group => group.some(name => classes.has(name))) && element.matches(selector.text || '*')) { value = rule.value; weight = selector.weight; }
    values.set(key, value);
    return value;
  }
  const resolve = (element: Element, value: string, pseudo: string): string => value.replace(new RegExp(String.raw`var\((--[\w-]+)(?:,(${inner}))?\)`, 'g'), (_, name: string, fallback?: string) => {
    const own = style(element, name, pseudo);
    return own && own !== 'initial' ? own : fallback === undefined ? missing : resolve(element, fallback.trim(), pseudo);
  }).trim();
  /** The value of a property, down to colours and lengths. */
  function style(element: Element, property: string, pseudo = ''): string {
    const value = declared(element, property, pseudo);
    if (value === 'currentColor' && property !== 'color') return style(element, 'color', pseudo);
    if (value !== undefined && value !== 'inherit') {
      const resolved = mixed(resolve(element, value, pseudo));
      // A custom property that reads one without a value has none itself, so the fallback of its reader counts.
      if (resolved.includes(missing)) return property.startsWith('--') ? '' : resolved.replaceAll(missing, '').trim();
      return resolved === 'currentColor' ? style(element, 'color', pseudo) : resolved;
    }
    if (!value && !inherits(property)) return '';
    if (pseudo) return style(element, property);
    return element.parentElement ? style(element.parentElement, property) : tokens[property] ?? '';
  }
  return {
    name: `${theme} ${mode}`,
    style,
    /** The contrast of two colours. An alpha colour is measured on what is under it, a transparent one is what is under it. */
    ratio(foreground: string, background = 'transparent', under = tokens['--hw-color-surface']!) {
      const back = channels(background === 'transparent' ? under : background, channels(under));
      const [low, high] = [luminance(channels(foreground, back)), luminance(back)].sort((a, b) => a - b);
      return (high! + 0.05) / (low! + 0.05);
    },
    /** The distance of two fills, hue included. The grey 100 of the source is 3.98 from white, the smallest step of the palette. */
    distance(fill: string, other = 'transparent', under = tokens['--hw-color-surface']!) {
      const base = channels(under), [a, b] = [fill, other].map(color => lab(color === 'transparent' ? base : channels(color, base)));
      return Math.hypot(...a!.map((value, index) => value - b![index]!));
    },
    /** The value of a token in this palette, for example `color-surface-hover`. */
    token: (name: string) => tokens[`--hw-${name}`]!,
  };
}
