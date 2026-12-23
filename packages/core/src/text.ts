// Hawiyah ships no user-visible or accessible-name strings. Every such string is
// supplied by the application; these helpers report a missing one during development.
declare const process: { env: { NODE_ENV?: string } };

type Console = { warn(message: string): void };
const reported = new Set<string>();

/** Development unless `process.env.NODE_ENV` is 'production'. A bundler replaces that
 * expression as a whole, so it is read without first testing for `process`: a production
 * bundle folds it to false in a browser, where `process` does not exist. Without a
 * bundler the read throws there, which means development.
 * `globalThis.__HAWIYAH_DEV__` (boolean) overrides the check for pages without a bundler. */
export function development(): boolean {
  const flag = (globalThis as { __HAWIYAH_DEV__?: unknown }).__HAWIYAH_DEV__;
  if (typeof flag === 'boolean') return flag;
  try { return process.env.NODE_ENV !== 'production'; } catch { return true; }
}

/** True for text that can be rendered: a string with a non-space character, a finite
 * number, a function (templated text), or any other non-empty rendered value. */
export function hasText(value: unknown): boolean {
  if (value === null || value === undefined || value === false || value === true) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  if (typeof value === 'number') return Number.isFinite(value);
  if (Array.isArray(value)) return value.some(hasText);
  return true;
}

/** Returns whether `value` is usable text. When it is not, warns once per
 * component and input in development and stays silent in production builds.
 * `provider` is named in the warning when it could give the text for every component.
 * It never substitutes a string: the caller renders nothing in its place. */
export function requireText(component: string, name: string, value: unknown, when?: string, provider?: string): boolean {
  if (hasText(value)) return true;
  warnInDevelopment(`${component}\u0000${name}`, `Hawiyah: ${component} requires "${name}"${when ? ` when ${when}` : ''}. Hawiyah ships no built-in strings, so the application supplies this text${provider ? `, at the component or once in ${provider}` : ''}; nothing is rendered in its place.`);
  return false;
}

/** Warns once per key in development and stays silent in production builds, as requireText
 * does. For authored markup that a controller cannot use as written. */
export function warnInDevelopment(key: string, message: string): void {
  if (!development() || reported.has(key)) return;
  reported.add(key);
  (globalThis as { console?: Console }).console?.warn(message);
}

/** Warns once in development that `component` does nothing with `input` in this case, such as `loading` "on a link". */
export function warnIgnored(component: string, input: string, when: string): void {
  warnInDevelopment(`${component}\u0000${input}\u0000ignored`, `Hawiyah: ${component} ignores "${input}" ${when}.`);
}

/** Forgets which warnings were already reported. Intended for tests. */
export function resetTextWarnings(): void {
  reported.clear();
}

/** Fills `{name}` placeholders in an application-supplied template, such as
 * "Page {page}". Unknown placeholders are kept as written, and `unknown` is called
 * with each of them; no words are added. */
export function formatTextTemplate(template: string, values: Readonly<Record<string, string | number>>, unknown?: (name: string) => void): string {
  return template.replace(/\{([A-Za-z][A-Za-z0-9]*)\}/g, (token, name: string) => {
    if (Object.hasOwn(values, name)) return String(values[name]);
    unknown?.(name);
    return token;
  });
}
