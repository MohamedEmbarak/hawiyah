// @vitest-environment node
import { readFileSync } from 'node:fs';
import * as core from '@hawiyah/core';
import { JSDOM, VirtualConsole } from 'jsdom';
import { afterEach, expect, it } from 'vitest';
import * as vanilla from '../src/index.js';
import { hookMarkup } from './fixtures/hook-markup.js';

// The built file, as a page loads it: scripts/build.mjs --only vanilla writes it.
const code = readFileSync(new URL('../dist/browser/hawiyah.min.js', import.meta.url), 'utf8');
const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { version: string };
type Page = JSDOM['window'] & { Hawiyah: typeof vanilla & typeof core & { version: string } };
const pages: JSDOM[] = [], problems: unknown[] = [];
async function open(html: string): Promise<Page> {
  const console = new VirtualConsole(); for (const type of ['jsdomError', 'error', 'warn'] as const) console.on(type, problem => problems.push(problem));
  const dom = new JSDOM(`<!doctype html><html lang="en"><body>${html}</body></html>`, { runScripts: 'dangerously', virtualConsole: console, url: 'https://example.test/' });
  pages.push(dom);
  if (dom.window.document.readyState !== 'complete') await new Promise(resolve => dom.window.addEventListener('load', resolve));
  return dom.window as unknown as Page;
}
const script = (attributes = '') => `<script ${attributes}>${code}</script>`;
const settled = () => new Promise(resolve => setTimeout(resolve, 10));
afterEach(() => { for (const page of pages.splice(0)) page.window.close(); expect(problems.splice(0)).toEqual([]); });

it('[BROWSER-FILE-01] puts everything of the package, the public functions of core and the version under one name', async () => {
  const page = await open(script());
  const names = [...Object.keys(vanilla), ...Object.keys(core)];
  // One name for one thing: nothing of one package may hide something of the other.
  expect(names.filter((name, index) => names.indexOf(name) !== index)).toEqual([]);
  expect(Object.keys(page.Hawiyah).sort()).toEqual([...names, 'version'].sort());
  expect(page.Hawiyah.version).toBe(version);
  expect(page.Hawiyah.formatNumber(1234.5, { locale: 'en-GB' })).toBe('1,234.5');
  expect(page.Hawiyah.convertCalendarDate({ year: 1451, month: 4, day: 1 }, 'islamic-umalqura')).toBe('2029-08-11');
});

it('[BROWSER-FILE-02] starts the page and what is added to it when the tag asks for it', async () => {
  const page = await open(`${hookMarkup.tabs!('a')}${script('data-hw-auto')}<main></main>${hookMarkup.accordion!('b')}`);
  const { document, Hawiyah } = page;
  expect(Hawiyah.getController(document.querySelector('[data-hw="tabs"]')!, 'tabs')?.value).toBe('data');
  expect(Hawiyah.getController(document.querySelector('[data-hw="accordion"]')!, 'accordion')).toBeDefined();
  document.querySelector('main')!.innerHTML = hookMarkup.tabs!('c'); await settled();
  expect(Hawiyah.getController(document.querySelector('main [data-hw="tabs"]')!, 'tabs')).toBeDefined();
});

it('[BROWSER-FILE-03] does nothing without the attribute until the page calls enhance', async () => {
  const page = await open(`${hookMarkup.tabs!('a')}${script()}`), tabs = page.document.querySelector('[data-hw="tabs"]')!, before = tabs.outerHTML;
  await settled();
  expect(tabs.outerHTML).toBe(before);
  const release = page.Hawiyah.enhance();
  expect(page.Hawiyah.getController(tabs, 'tabs')).toBeDefined();
  release(); expect(tabs.outerHTML).toBe(before);
});

it('[BROWSER-FILE-04] starts once when the file is on the page twice', async () => {
  const count = '<script>var first = Hawiyah, starts = 0, enhance = first.enhance; first.enhance = function () { starts++; return enhance.apply(this, arguments); };</script>';
  const twice = await open(`${hookMarkup.tabs!('a')}${script('data-hw-auto')}${count}${script('data-hw-auto')}`) as Page & { first: object; starts: number };
  expect([twice.starts, twice.first === twice.Hawiyah]).toEqual([0, true]);
  // The first tag brought only the global, and the second asks for the start.
  const later = await open(`${hookMarkup.tabs!('a')}${script()}${count}${script('data-hw-auto')}`) as Page & { first: object; starts: number };
  expect([later.starts, later.first === later.Hawiyah]).toEqual([1, true]);
});

it('[BROWSER-FILE-05] takes its name although an element of the page has it as its id', async () => {
  const page = await open(`<div id="Hawiyah"></div>${hookMarkup.tabs!('a')}${script('data-hw-auto')}`);
  expect(page.Hawiyah.getController(page.document.querySelector('[data-hw="tabs"]')!, 'tabs')).toBeDefined();
});

it('[BROWSER-FILE-06] needs nothing else, runs no text as code and names everything it includes', () => {
  expect(code).not.toMatch(/\bimport\s*[({'"*]|\brequire\s*\(|\bexport\s*[{*]|\beval\s*\(|\bnew Function\b|sourceMappingURL/u);
  const [comment] = /^\/\*![\s\S]*?\*\//u.exec(code)!;
  for (const text of [`Hawiyah ${version}`, 'Apache License, Version 2.0', '@internationalized/date 3.', 'TC39 Temporal proposal', 'HijriDate 2.3.0', 'Permission is hereby granted, free of charge', 'THE SOFTWARE IS PROVIDED "AS IS"']) expect(comment).toContain(text);
});
