import { cssVariableNames, densities, themeFoundations, themes, tokens } from './generated.js';

export { cssVariableNames, densities, themes, tokenNames, tokens } from './generated.js';

export type Theme = keyof typeof themes | 'custom';
/** `system` is the mode of the device, and follows it while the page is open. */
export type ColorMode = 'light' | 'dark' | 'system';
/** `auto` is for the attribute `data-hw-density`: the browser takes the sizes of `mobile` for a finger or a narrow window, else those of `comfortable`. */
export type Density = keyof typeof densities | 'auto';
export type TokenName = (typeof cssVariableNames)[number];
type Paths<T> = { [K in keyof T & string]: T[K] extends object ? `${K}.${Paths<T[K]>}` : K }[keyof T & string];
export type TokenPath = Paths<typeof tokens>;
export type ThemeVariables = Record<TokenName, string>;
export type ThemeOverrides = Partial<Record<TokenName, string | number>>;

export interface ThemeOptions {
  /** Custom starts with DGA reference defaults; supply overrides for your brand. */
  theme?: Theme;
  /** `system` gives `light-dark()` values. They follow the `color-scheme` of the element, which `data-hw-mode="system"` sets. */
  mode?: ColorMode;
  /** One of the fixed densities: `auto` throws, because one object cannot hold the sizes of two screens. */
  density?: Density;
}

function flatten(value: object, path: string[] = []): Record<string, string> {
  return Object.fromEntries(Object.entries(value).flatMap(([key, child]: [string, unknown]) => {
    const next = [...path, key];
    return child !== null && typeof child === 'object'
      ? Object.entries(flatten(child, next))
      : [[`--hw-${next.join('-')}`, String(child)]];
  }));
}

/** Plain CSS variables for SSR, style objects, documentation, and agency themes. */
export function createThemeVariables(overrides: ThemeOverrides = {}, options: ThemeOptions = {}): ThemeVariables {
  const { theme = 'dga', mode = 'light', density = 'comfortable' } = options;
  if (density === 'auto') throw new Error('Hawiyah: createThemeVariables has no density "auto", because one object cannot hold the sizes of two screens. Set data-hw-density="auto" on the element.');
  const base = theme === 'custom' ? 'dga' : theme, dark = flatten(themes[base].dark);
  const values = {
    ...flatten(tokens),
    ...flatten(themeFoundations[base]),
    ...flatten(themes[base][mode === 'dark' ? 'dark' : 'light']),
    ...flatten(densities[density]),
  } as ThemeVariables;
  // An alias, such as the colours of code, follows the colour it names.
  if (mode === 'system') for (const [name, value] of Object.entries(dark)) if (!value.startsWith('var(')) values[name as TokenName] = `light-dark(${values[name as TokenName]}, ${value})`;
  for (const name of cssVariableNames) {
    const value = overrides[name];
    if (value !== undefined) values[name] = String(value);
  }
  return values;
}
