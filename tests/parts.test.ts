import '@angular/compiler';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { Fragment, useState } from 'react';
import { beforeAll, describe, expect, it } from 'vitest';
import { defineComponent, shallowRef } from 'vue';
import * as angular from '../packages/angular/dist/fesm2022/hawiyah-angular.mjs';
import * as react from '../packages/react/src/index';
import * as vanilla from '../packages/vanilla/src/index';
import * as vue from '../packages/vue/src/index';
import { pageTables, readParts, readme, staleRows, withTables } from '../scripts/parts.mjs';
import { stubNativeDialog } from './helpers/native-dialog';
import { adapters, compared, isState, render, rendered, type Adapter, type Fixture, type Libraries, type Rendered } from './parts/support';

type Attributes = Record<string, string[]>;
interface Part { class: string; element: string; description: string; attributes?: Attributes; authored?: Attributes; recipe?: true; hook?: true; note?: string; since: string }
interface Property { name: string; default: string; description: string; note?: string; since: string }
const files = readParts() as Record<string, { name: string; note?: string; parts: Part[]; properties?: Property[] }>;
const parts = Object.values(files).flatMap(file => file.parts), byClass = new Map(parts.map(part => [part.class, part]));
const listed = new Set(parts.flatMap(part => Object.keys(part.attributes ?? {})));

const fixtures = Object.fromEntries(Object.entries(import.meta.glob<Fixture>(['./parts/*.ts', '!./parts/support.ts'], { eager: true, import: 'default' })).map(([path, fixture]) => [path.slice('./parts/'.length, -'.ts'.length), fixture]));
const names: Record<Adapter, string> = { vanilla: 'HTML', react: 'React', vue: 'Vue', angular: 'Angular' };
/** The components of React that a fixture has asked for. */
const asked = new Set<string>();
const libraries = { vanilla, react: new Proxy(react, { get: (all, name) => { asked.add(String(name)); return Reflect.get(all, name); } }), vue, angular } as unknown as Libraries;
const cache = new Map<string, Promise<Rendered[]>>();
const rendering = (id: string, adapter: Adapter) => {
  const key = `${adapter} ${id}`;
  if (!cache.has(key)) cache.set(key, render(fixtures[id]!, adapter, libraries, root => rendered(root, listed)));
  return cache.get(key)!;
};
/** Everything that one adapter renders in all fixtures. */
const everything = async (adapter: Adapter) => { const all: Rendered[] = []; for (const id of Object.keys(fixtures)) all.push(...await rendering(id, adapter)); return all; };

/** States that the stylesheet draws and that are not listed, because the four adapters do not write them alike yet. */
const unsettled: Record<string, string> = {
  'hw-calendar-day[data-outside]': 'in part `data-outside=""`, in part `"true"`', 'hw-calendar-day[data-selected]': 'the same', 'hw-calendar-day[aria-selected]': 'on the cell of the day in all four',
  'hw-calendar-day[data-today]': 'only without a framework, beside the `aria-current` of all four',
  'hw-pagination-gap-trigger[aria-disabled]': 'in a disabled fieldset, where the pagination without a framework has no such button',
  'hw-menu[data-side]': 'no component writes it, and no page explains it', 'hw-popover[data-side]': 'the same',
  'hw-pin-input[data-size]': 'on an input that has the class itself; the component has no size yet', 'input.hw-pin-input': 'the component has the class on its field',
};
const css = ['packages/styles/src', 'packages/styles/src/components'].flatMap(folder => readdirSync(folder).filter(file => file.endsWith('.css')).map(file => readFileSync(`${folder}/${file}`, 'utf8'))).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
/** Each element that a rule names beside a class, such as `img.hw-avatar`. */
const tagged = [...css.matchAll(/(?<![\w.#-])([a-z][a-z0-9-]*)((?:\.[a-z][\w-]*)+)/g)].flatMap(([, tag, chain]) => [...chain!.matchAll(/\.(hw-[a-z0-9-]+)/g)].map(match => [tag!, match[1]!] as const));

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
beforeAll(() => {
  stubNativeDialog();
  const Observer = class { observe() {} unobserve() {} disconnect() {} };
  Object.assign(globalThis, { ResizeObserver: Observer, IntersectionObserver: Observer });
  window.matchMedia ??= (query => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} })) as typeof window.matchMedia;
});

const allows = (attributes: Attributes | undefined, name: string, value?: string) => { const values = attributes?.[name]; return !!values && (value === undefined || !values.length || values.includes(value)); };

/** What an adapter renders and the files do not list. */
function unlisted(id: string, adapter: Adapter, all: Rendered[], apart = fixtures[id]!.apart ?? {}): string[] {
  const where = names[adapter], enter = `Enter it in packages/styles/parts; an inner detail stands under "apart" in tests/parts/${id}.ts.`;
  return all.flatMap(({ element, classes, attributes }) => {
    const known = classes.flatMap(name => byClass.get(name) ?? []), node = `<${element} class="${classes.join(' ')}">`;
    return [
      ...classes.filter(name => !byClass.has(name) && !(name in apart)).map(name => `${where}: the class ${name} on ${node} is not listed. ${enter}`),
      ...known.filter(part => part.element !== '*' && !(part.class in apart) && !part.element.split(', ').includes(element)).map(part => `${where}: ${part.class} stands on <${element}>, and the list says ${part.element}.`),
      ...known.length ? Object.entries(attributes).filter(([name, value]) => !(name in apart) && !known.some(part => allows(part.attributes, name, value))).map(([name, value]) => `${where}: the state ${name}="${value}" on ${node} is not listed. ${enter}`) : [],
    ];
  });
}

/** One fixture in the four adapters. */
async function four(id: string) { const seen = {} as Record<Adapter, Rendered[]>; for (const adapter of adapters) seen[adapter] = await rendering(id, adapter); return seen; }
/** What the comparison sees of an adapter. The host of an Angular component is an element of its own; the list names it beside the element of the others. */
function besideReact(seen: Record<Adapter, Rendered[]>, adapter: Adapter, fixture: Pick<Fixture, 'apart'>) {
  const own = compared(seen.react, fixture);
  return compared(seen[adapter], fixture).map((node, index) => node.element.includes('-') ? { ...node, element: own[index]?.element ?? node.element } : node);
}

describe('The parts of the components', () => {
  it.each(Object.keys(fixtures))('[PARTS-01] %s: four adapters, one markup, and every class and state of it is listed', async id => {
    const seen = await four(id);
    expect([...new Set(adapters.flatMap(adapter => unlisted(id, adapter, seen[adapter])))]).toEqual([]);
    for (const adapter of adapters) expect(besideReact(seen, adapter, fixtures[id]!), `${names[adapter]} renders what React renders`).toEqual(besideReact(seen, 'react', fixtures[id]!));
  });

  it('[PARTS-02] every listed part and every state of it shows in the four adapters', async () => {
    const problems: string[] = [];
    for (const adapter of adapters) {
      const all = await everything(adapter);
      for (const part of parts.filter(part => !part.recipe)) {
        const nodes = all.filter(node => node.classes.includes(part.class));
        if (!nodes.length) problems.push(`${names[adapter]}: ${part.class}`);
        else problems.push(...Object.keys(part.attributes ?? {}).filter(name => !nodes.some(node => name in node.attributes)).map(name => `${names[adapter]}: ${part.class}[${name}]`));
      }
    }
    expect(problems, 'listed in packages/styles/parts, and no file of tests/parts shows it').toEqual([]);
  });

  it('[PARTS-03] every component has a file and shows in a fixture', async () => {
    await everything('react');
    const ids = (JSON.parse(readFileSync('components.json', 'utf8')) as { components: { id: string }[] }).components.map(({ id }) => id);
    expect(ids.filter(id => !(id in files))).toEqual([]);
    // The provider renders no element.
    expect(Object.keys(react).filter(name => /^[A-Z]/.test(name) && name !== 'HawiyahProvider' && !asked.has(name))).toEqual([]);
  });

  it('[PARTS-04] every class of the stylesheet is listed once, and one without a rule of its own is a hook', () => {
    const styled = new Set([...css.matchAll(/\.(hw-[a-z0-9-]+)/g)].map(match => match[1]!)), inside = new Set(Object.values(fixtures).flatMap(fixture => Object.keys(fixture.apart ?? {})));
    expect(parts.map(part => part.class).filter((name, index, all) => all.indexOf(name) !== index)).toEqual([]);
    expect([...styled].filter(name => !byClass.has(name) && !inside.has(name)).sort()).toEqual([]);
    expect(parts.filter(part => styled.has(part.class) === Boolean(part.hook)).map(part => part.class)).toEqual([]);
    // An element that a rule names beside a class is one that the list names.
    expect(tagged.filter(([tag, name]) => { const element = byClass.get(name)?.element ?? '*'; return element !== '*' && !element.split(', ').includes(tag) && !(`${tag}.${name}` in unsettled); }).map(pair => pair.join('.'))).toEqual([]);
  });

  it('[PARTS-05] every state that the stylesheet draws is listed', async () => {
    const all: Rendered[] = [], problems = new Set<string>(), drawn = new Set(tagged.map(pair => pair.join('.'))); for (const adapter of adapters) all.push(...await everything(adapter));
    for (const [, name, list] of css.matchAll(/\.(hw-[a-z0-9-]+)((?:\[[^\]]+\]|:(?!has\()[a-z-]+(?:\([^()]*\))?)+)/g)) for (const [, attribute, value] of list!.matchAll(/\[([\w-]+)(?:[~|^$*]?=['"]?([^'"\]]*)['"]?)?\]/g)) {
      drawn.add(`${name}[${attribute}]`);
      const part = byClass.get(name!); if (!part || !isState(attribute!) || `${name}[${attribute}]` in unsettled) continue;
      const beside = new Set(all.filter(node => node.classes.includes(name!)).flatMap(node => node.classes));
      if (![part, ...[...beside].flatMap(other => byClass.get(other) ?? [])].some(({ attributes, authored }) => allows(attributes, attribute!, value) || allows(authored, attribute!, value))) problems.add(`${name}[${attribute}${value === undefined ? '' : `="${value}"`}]`);
    }
    expect([...problems].sort()).toEqual([]);
    expect(Object.keys(unsettled).filter(state => !drawn.has(state)), 'the stylesheet does not draw these any more: take them out of "unsettled"').toEqual([]);
  });

  it('[PARTS-06] every property that an application may set has the default of the stylesheet', () => {
    const flat = (text: string) => text.replace(/\s+/g, ' ').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').trim(), sheet = flat(css), properties = Object.values(files).flatMap(file => file.properties ?? []);
    // Each once, and none that is private or that names a private one as its default.
    expect(properties.filter(({ name, default: value }, index) => properties.findIndex(other => other.name === name) !== index || `${name} ${value}`.includes('--_')).map(property => property.name)).toEqual([]);
    /** The values that a property can have without the application: what a rule gives it, and what stands after it in var(). */
    const defaults = (name: string, depth = 0): string[] => {
      const found = [...sheet.matchAll(new RegExp(`(?<![\\w-])${name}: ([^;}]+)`, 'g'))].map(match => match[1]!.trim());
      for (const match of sheet.matchAll(new RegExp(`var\\(${name}, `, 'g'))) {
        let end = match.index + match[0].length; const start = end;
        for (let open = 1; open; end++) open += sheet[end] === '(' ? 1 : sheet[end] === ')' ? -1 : 0;
        found.push(sheet.slice(start, end - 1).trim());
      }
      // A theme and a private name stand between: --hw-tooltip-padding falls back to --hw-profile-tooltip-padding.
      return depth > 3 ? found : [...found, ...found.flatMap(value => { const next = /^var\((--(?:hw-profile|_hw|hw-icon-context)-[\w-]+)/.exec(value)?.[1]; return next ? defaults(next, depth + 1) : []; })];
    };
    expect(properties.filter(property => !defaults(property.name).includes(flat(property.default))).map(property => `${property.name}: ${property.default}, and not one of ${[...new Set(defaults(property.name))].join(' ; ')}`)).toEqual([]);
  });

  it('[PARTS-07] the tables of the README are written from the files', () => {
    const text = readFileSync(readme, 'utf8').replaceAll('\r\n', '\n');
    expect(text === withTables(text, files), 'packages/styles/README.md is behind packages/styles/parts: run node scripts/parts.mjs').toBe(true);
  });

  it('[PARTS-08] the tables of the parts on the page of a component say what the files say', () => {
    const page = `# Tooltip\n\n${pageTables([files['tooltip']!])}\n\nTable: Keyboard interaction of Tooltip\n\n| Key | What it does |\n`;
    expect(staleRows(page, files, 'tooltip')).toEqual([]);
    expect(staleRows(page.replace('hw-tooltip-trigger', 'hw-tooltip-button'), files, 'tooltip').map(line => line.split('`')[1])).toEqual(['hw-tooltip-button', 'hw-tooltip-trigger']);
    // Only the pages that wait for a release describe the lists of today.
    const folder = 'docs/unreleased/components', pages = existsSync(folder) ? readdirSync(folder).flatMap(name => /^([a-z-]+)\.md$/.exec(name)?.[1] ?? []) : [];
    expect(pages.flatMap(id => staleRows(readFileSync(`${folder}/${id}.md`, 'utf8'), files, id).map(line => `${folder}/${id}.md: ${line}`)), 'node scripts/parts.mjs --page <id> prints the tables of a page').toEqual([]);
  });

  it('[PARTS-09] an exception goes when the adapters agree without it', async () => {
    const needless: string[] = [];
    for (const [id, { apart = {} }] of Object.entries(fixtures)) for (const name of Object.keys(apart)) {
      const seen = await four(id), rest = Object.fromEntries(Object.entries(apart).filter(([key]) => key !== name));
      if (adapters.every(adapter => !unlisted(id, adapter, seen[adapter], rest).length && JSON.stringify(besideReact(seen, adapter, { apart: rest })) === JSON.stringify(besideReact(seen, 'react', { apart: rest })))) needless.push(`tests/parts/${id}.ts: ${name}`);
    }
    expect(needless, 'take these out of "apart"').toEqual([]);
  });

  it('[PARTS-10] the class of a number field stands once, on its root, and stays there when a hint goes', async () => {
    const steps = { incrementLabel: 'More', decrementLabel: 'Fewer' }, named = { 'aria-label': 'Copies' };
    // The field, else the row of the buttons, else the input. A frame that came with a hint stays without it.
    const cases: [root: string, first: object, then?: object][] = [
      ['div.hw-field', { ...steps, label: 'Copies' }], ['div.hw-number-field-control', { ...steps, ...named }], ['input.hw-input', named],
      ['div.hw-field', { ...steps, ...named, hint: 'At most 9' }, { ...steps, ...named }],
    ];
    for (const [root, first, then = first] of cases) {
      const fixture: Fixture = {
        vanilla: '', angular: '', show: host => host.querySelector('button')!.click(),
        react: ({ NumberField }, h) => [h(function Page() { const [props, change] = useState(first); return h(Fragment, null, h('button', { onClick: () => change(then) }), h(NumberField, props)); })],
        vue: ({ NumberField }, h) => [h(defineComponent(() => { const props = shallowRef(first); return () => [h('button', { onClick: () => { props.value = then; } }), h(NumberField, props.value)]; }))],
      };
      for (const adapter of ['react', 'vue'] as const) {
        const found = await render(fixture, adapter, libraries, host => [...host.querySelectorAll('.hw-number-field')].map(node => `${node.parentElement === host ? '' : 'inside '}${node.localName}.${[...node.classList].find(name => name !== 'hw-number-field')}`));
        expect(found, `${names[adapter]}: ${JSON.stringify(then)}`).toEqual([root]);
      }
    }
  });
});
