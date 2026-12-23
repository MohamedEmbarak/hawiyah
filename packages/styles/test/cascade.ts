import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const source = resolve(import.meta.dirname, '../src');
/** The source of a stylesheet without its comments: of a component, or a public one. */
export const sheet = (name: string) => readFileSync(existsSync(resolve(source, 'components', name)) ? resolve(source, 'components', name) : resolve(source, name), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
/** The names of the sheets in the order in which components.css joins them. */
export const sheets = [...readFileSync(resolve(source, 'components.css'), 'utf8').matchAll(/@import '\.\/(?:components\/)?([\w-]+\.css)';/g)].map(match => match[1]!);

/** The parts of a list, separated by commas outside parentheses. */
export function list(selectors: string): string[] {
  const parts = ['']; let depth = 0;
  for (const letter of selectors) { depth += letter === '(' ? 1 : letter === ')' ? -1 : 0; if (letter === ',' && !depth) parts.push(''); else parts[parts.length - 1] += letter; }
  return parts.map(part => part.trim());
}
/** Classes, attributes and pseudo-classes weigh 100, types and pseudo-elements 1. */
export function specificity(selector: string): number {
  let inner = 0;
  // A quoted value is part of its attribute, not a type of its own.
  selector = selector.replace(/(['"]).*?\1/g, '');
  // :is, :not and :has weigh as much as their heaviest argument, :where nothing.
  const outer = selector.replace(/:(is|not|has|where)\(((?:[^()]|\((?:[^()]|\([^()]*\))*\))*)\)/g, (_, name: string, argument: string) => { if (name !== 'where') inner += Math.max(...list(argument).map(specificity)); return ''; });
  return inner + 100 * (outer.match(/[.[]|(?<!:):(?!:)/g) ?? []).length + (outer.match(/(?<![\w.:[=-])[a-z][\w-]*|::[\w-]+/g) ?? []).length;
}
/** The value that `css` gives to `property` of `element`. jsdom applies rules in source order: it compares no specificity
 * and evaluates no media or container query. `media` names the queries that match; the others are left out. */
export function cascade(css: string, element: Element, property: string, media: readonly string[] = []): string | undefined {
  const flat = css.replace(/@(?:media|container) ([^{]+)\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g, (_, query: string, body: string) => media.includes(query.trim()) ? body : '');
  let value: string | undefined, weight = -1;
  for (const [, selectors, body] of flat.matchAll(/([^{};]+)\{([^{}]*)\}/g)) {
    const declared = new RegExp(`(?:^|;)\\s*${property}\\s*:\\s*([^;]+)`).exec(body!)?.[1]!.trim();
    if (declared === undefined || selectors!.includes('@')) continue;
    for (const selector of list(selectors!)) if (!selector.includes('::') && element.matches(selector) && specificity(selector) >= weight) { value = declared; weight = specificity(selector); }
  }
  return value;
}
