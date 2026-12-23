import { missingTextWarnings } from './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { giveShellLayout, keptInView, watched } from '../../core/test/fixtures/layout';
import { layoutAttributes, shellCases, shellParts } from '../../core/test/fixtures/layout-cases';
import { page } from './fixtures/page';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); vi.unstubAllGlobals(); vi.restoreAllMocks(); document.head.replaceChildren(); document.body.replaceChildren(); });
const region = (name: string) => `<p hwShell${name[0]!.toUpperCase()}${name.slice(1)}>${name}</p>`;

it.each(shellCases.map((entry, index) => [index, entry] as const))('[SHELL-03] shell case %i writes the same attributes and parts as in React and Vue', (_, { props, regions, written, parts }) => {
  const { root } = page(`<hw-app-shell skipLabel="Skip" ${Object.keys(props).map(name => `[${name}]="${name}"`).join(' ')}>${regions.map(region).join('')}Main</hw-app-shell>`, props);
  expect(layoutAttributes(root.innerHTML)[0]).toEqual(written);
  expect(shellParts(root.innerHTML)).toEqual(parts);
});

it('[SHELL-04] keeps in view what `sticky` names, and leaves nothing behind', () => {
  giveShellLayout();
  const { fixture, update } = page<{ sticky?: string }>(`<hw-app-shell skipLabel="Skip" sidebarLabel="Sections" asideLabel="Help" [sticky]="$any(sticky)">${['header', 'sidebar', 'aside'].map(region).join('')}Main</hw-app-shell>`, { sticky: 'none' });
  expect(keptInView()).toEqual(['', null, null]);
  update({ sticky: 'all' }); expect(keptInView()).toEqual(['72px', '0', '0']);
  update({ sticky: 'header' }); expect(keptInView()).toEqual(['72px', null, null]);
  update({ sticky: 'sidebar' }); expect(keptInView()).toEqual(['', '0', '0']);
  update({ sticky: undefined }); expect(keptInView()).toEqual(['', null, null]);
  update({ sticky: 'all' }); expect(keptInView()).toEqual(['72px', '0', '0']);
  fixture.destroy(); expect(document.documentElement.hasAttribute('style')).toBe(false); expect(watched()).toBe(0);
});

it('[SHELL-05] asks for the names of two side areas, and for none of a sidebar alone', () => {
  const missing = () => missingTextWarnings().map(message => /"(\w+)" when (.*?)\./.exec(message)?.slice(1));
  const { root } = page(`<hw-app-shell skipLabel="Skip">${region('sidebar')}Main</hw-app-shell>`); expect(missing()).toEqual([]); expect(root.querySelector('aside')!.hasAttribute('aria-label')).toBe(false);
  page(`<hw-app-shell skipLabel="Skip">Main${region('aside')}</hw-app-shell>`); expect(missing()).toEqual([['asideLabel', 'content marked hwShellAside is given']]);
  const second = page(`<hw-app-shell skipLabel="Skip" sidebarLabel=" " asideLabel="Help">${region('sidebar')}Main${region('aside')}</hw-app-shell>`); expect(missing().map(entry => entry?.[0])).toEqual(['asideLabel', 'sidebarLabel']);
  expect([...second.root.querySelectorAll('aside')].map(side => side.getAttribute('aria-label'))).toEqual([null, 'Help']);
});
