import { shellTexts } from '../../i18n/shell';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { CodeBlockIds } from '../../content/code-block';
import { ModeService } from '../../core/mode';
import { ARABIC_SCRIPT } from '../../i18n/text';
import { LandingCommand } from './command';
import { feature } from './feature';
import { landingTexts } from './i18n';
import { formatPaneDate, otherCalendarHint, paneLocale } from './pane';
import { answerParts } from './questions';
import { INITIAL_PANES, INSTALL, LandingState, describePane, paneOrder } from './state';

type Tree = { readonly [key: string]: unknown };

/** Dotted key paths of a text dictionary; functions and strings are leaves. */
function paths(tree: Tree, prefix = ''): string[] {
  return Object.entries(tree).flatMap(([key, value]) =>
    value && typeof value === 'object' ? paths(value as Tree, `${prefix}${key}.`) : [`${prefix}${key}`],
  );
}

function leaf(tree: Tree, path: string): unknown {
  return path.split('.').reduce<unknown>((node, key) => (node as Tree)[key], tree);
}

const sample = (value: unknown): string => {
  if (typeof value === 'function') {
    const result: unknown = (value as (...args: unknown[]) => unknown)('A', 'B', 'C', 'D', 'E');
    return typeof result === 'string' ? result : JSON.stringify(result);
  }
  return Array.isArray(value) ? value.join(' ') : String(value);
};

function state(): LandingState {
  TestBed.configureTestingModule({ providers: [LandingState] });
  return TestBed.inject(LandingState);
}

describe('landing texts', () => {
  it('have the same keys in both languages and no empty value', () => {
    const en = paths(landingTexts.en as unknown as Tree).sort();
    const ar = paths(landingTexts.ar as unknown as Tree).sort();
    expect(ar).toEqual(en);
    for (const lang of ['ar', 'en'] as const) {
      for (const path of en) expect(sample(leaf(landingTexts[lang] as unknown as Tree, path)).trim(), `${lang}.${path}`).not.toBe('');
    }
  });

  it('write every Arabic value in Arabic script', () => {
    for (const path of paths(landingTexts.ar as unknown as Tree)) {
      expect(ARABIC_SCRIPT.test(sample(leaf(landingTexts.ar as unknown as Tree, path))), path).toBe(true);
    }
  });

  it('state the compliance position without a claim of certification or official status', () => {
    expect(landingTexts.en.compliance.statement).toBe(
      'Hawiyah is a UI component library built to comply with the DGA Platforms Code. It is not an official DGA product and holds no certification.',
    );
    // One string in one source: the landing and the footer show the same sentence.
    expect(landingTexts.en.compliance.statement).toBe(shellTexts.en.footerDescription);
    expect(landingTexts.ar.compliance.statement).toBe(shellTexts.ar.footerDescription);
    const all = paths(landingTexts.en as unknown as Tree).map((path) => sample(leaf(landingTexts.en as unknown as Tree, path)));
    for (const text of all) {
      expect(/certified|accredited|endorsed/i.test(text), text).toBe(false);
      expect(/official/i.test(text.replace('not an official DGA product', '')), text).toBe(false);
    }
  });

  it('write the statement as its phrases joined with spaces', () => {
    for (const lang of ['ar', 'en'] as const) {
      const lead = landingTexts[lang].lead;
      expect(lead.phrases).toHaveLength(3);
      expect(lead.phrases.join(' ')).toBe(lead.statement);
    }
  });

  it('give the landing a title with the brand first and a description of at most 160 characters', () => {
    expect(landingTexts.en.documentTitle).toBe('Hawiyah · UI components built to comply with the DGA Platforms Code');
    expect(landingTexts.ar.documentTitle.startsWith('هوية · ')).toBe(true);
    const en = landingTexts.en.description(INSTALL.componentCount);
    expect(en.startsWith(landingTexts.en.lead.statement.replace(/\.$/, ''))).toBe(true);
    for (const lang of ['ar', 'en'] as const) {
      // HWP-DESC (scripts/page-guards): at most 160 characters.
      expect([...landingTexts[lang].description(INSTALL.componentCount)].length, lang).toBeLessThanOrEqual(160);
      expect(landingTexts[lang].description(INSTALL.componentCount)).toContain(String(INSTALL.componentCount));
      expect(landingTexts[lang].lead.body(INSTALL.componentCount)).toContain(String(INSTALL.componentCount));
    }
  });

  it('answer the same eight questions in both languages, the version from the pin', () => {
    const en = landingTexts.en.questions.items(INSTALL.pin);
    const ar = landingTexts.ar.questions.items(INSTALL.pin);
    expect(en).toHaveLength(8);
    expect(ar).toHaveLength(8);
    for (const item of [...en, ...ar]) {
      expect(item.q.trim()).not.toBe('');
      expect(item.a.trim()).not.toBe('');
      // Every code run is closed.
      expect(item.a.split('`').length % 2, item.a).toBe(1);
    }
    for (const item of ar) {
      expect(ARABIC_SCRIPT.test(item.q), item.q).toBe(true);
      expect(ARABIC_SCRIPT.test(item.a), item.a).toBe(true);
    }
    expect(en[2]?.a).toContain(INSTALL.pin);
    expect(ar[2]?.a).toContain(INSTALL.pin);
    for (const item of en) expect(/—/.test(item.q + item.a), item.a).toBe(false);
  });
});

describe('answer parts', () => {
  it('split an answer at its backticks into text and code runs', () => {
    expect(answerParts('Set `lang` and `dir` on it.')).toEqual([
      { text: 'Set ', code: false },
      { text: 'lang', code: true },
      { text: ' and ', code: false },
      { text: 'dir', code: true },
      { text: ' on it.', code: false },
    ]);
    expect(answerParts('`styles.css` first')).toEqual([
      { text: 'styles.css', code: true },
      { text: ' first', code: false },
    ]);
    expect(answerParts('No code.')).toEqual([{ text: 'No code.', code: false }]);
  });
});

describe('landing feature', () => {
  it('claims the language root and prerenders it in both languages', async () => {
    expect(feature.id).toBe('landing');
    expect(feature.order).toBe(10);
    expect(feature.routes.map((route) => route.path)).toEqual(['']);
    expect(feature.nav).toBeUndefined();
    const server = feature.serverRoutes(['ar', 'en']);
    expect(server.map((route) => route.path)).toEqual(['']);
    const route = server[0] as { getPrerenderParams?: () => Promise<Record<string, string>[]> };
    expect(await route.getPrerenderParams?.()).toEqual([{ lang: 'ar' }, { lang: 'en' }]);
  });
});

describe('install chooser state', () => {
  it('starts with Angular and npm and follows every choice of the twelve pairs', () => {
    const s = state();
    expect(s.command()).toBe('npm install @hawiyah/styles@0.3.0 @hawiyah/angular@0.3.0');
    expect(s.swapped()).toBeNull();
    for (const manager of INSTALL.managers) {
      s.chooseManager(manager);
      for (const framework of INSTALL.frameworks) {
        s.chooseFramework(framework);
        expect(s.command()).toBe(INSTALL.commands[manager][framework]);
        expect(s.command()).toContain(`${INSTALL.adapters[framework]}@${INSTALL.pin}`);
      }
    }
  });

  it('records which listing changed and ignores unknown values', () => {
    const s = state();
    s.chooseFramework('react');
    expect(s.swapped()).toBe('framework');
    s.chooseManager('pnpm');
    expect(s.swapped()).toBe('manager');
    s.chooseFramework('svelte');
    s.chooseManager('bun');
    expect(s.framework()).toBe('react');
    expect(s.manager()).toBe('pnpm');
  });
});

describe('containers', () => {
  it('put the container in the page language first', () => {
    expect(paneOrder('ar')).toEqual(['a', 'b']);
    expect(paneOrder('en')).toEqual(['b', 'a']);
    expect(INITIAL_PANES.a).toMatchObject({ lang: 'ar', dir: 'rtl' });
    expect(INITIAL_PANES.b).toMatchObject({ lang: 'en', dir: 'ltr' });
  });

  it('follow the page mode until their own mode is changed, and replay only on a change', () => {
    const s = state();
    const mode = TestBed.inject(ModeService);
    mode.mode.set('dark');
    expect(s.views().a.mode).toBe('dark');
    expect(s.patch('a', { mode: 'dark' })).toBe(false);
    expect(s.revisions()).toEqual({ a: 0, b: 0 });
    expect(s.patch('a', { mode: 'light' })).toBe(true);
    mode.mode.set('dark');
    expect(s.views().a.mode).toBe('light');
    expect(s.views().b.mode).toBe('dark');
    expect(s.patch('b', { density: 'compact', dir: 'rtl' })).toBe(true);
    expect(s.revisions()).toEqual({ a: 1, b: 1 });
    s.reset();
    expect(s.panes()).toEqual(INITIAL_PANES);
    expect(s.revisions()).toEqual({ a: 2, b: 2 });
    s.reset();
    expect(s.revisions()).toEqual({ a: 2, b: 2 });
  });

  it('announce the attributes in the page language', () => {
    const pane = { lang: 'en' as const, dir: 'rtl' as const, mode: null, density: 'compact' as const };
    expect(describePane(landingTexts.en, 'b', pane, 'dark')).toBe('Container B: English, Right to left, Dark, Compact');
    expect(describePane(landingTexts.ar, 'a', INITIAL_PANES.a, 'light')).toBe('الحاوية أ: العربية، من اليمين إلى اليسار، فاتح، مريحة');
  });

  it('show the other calendar of the date in the container language, isolated', () => {
    expect(paneLocale('ar')).toBe('ar-SA');
    expect(paneLocale('en')).toBe('en-GB');
    const gregorian = formatPaneDate('2026-12-20', 'en', 'gregory');
    expect(gregorian.startsWith('⁨')).toBe(true);
    expect(gregorian.endsWith('⁩')).toBe(true);
    expect(gregorian).toContain('2026');
    expect(otherCalendarHint('2026-12-20', 'en', 'gregory')).toMatch(/^Umm al-Qura: ⁨.*1448.*⁩$/);
    expect(otherCalendarHint('2026-12-20', 'ar', 'islamic-umalqura')).toMatch(/^بالتقويم الميلادي: ⁨/);
    expect(otherCalendarHint('', 'en', 'gregory')).toBe('No date selected');
  });
});

@Component({
  selector: 'guide-test-command-host',
  imports: [LandingCommand],
  template: `<guide-landing-command [text]="text()" [title]="'Terminal'" [live]="live()" />`,
})
class CommandHost {
  readonly text = signal('npm install a');
  readonly live = signal(false);
}

describe('landing command', () => {
  const original = Object.getOwnPropertyDescriptor(window, 'matchMedia');
  /** The reader's motion preference, as window.matchMedia reports it. */
  const setMotion = (allowed: boolean) => {
    const matchMedia = (query: string) =>
      ({ matches: allowed === query.includes('no-preference'), media: query, addEventListener: () => undefined, removeEventListener: () => undefined }) as unknown as MediaQueryList;
    Object.defineProperty(window, 'matchMedia', { configurable: true, writable: true, value: matchMedia });
  };
  const render = () => {
    TestBed.configureTestingModule({ imports: [CommandHost], providers: [CodeBlockIds] });
    const fixture = TestBed.createComponent(CommandHost);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const change = (text: string) => {
      fixture.componentInstance.text.set(text);
      fixture.componentInstance.live.set(true);
      fixture.detectChanges();
    };
    const ghosts = () => Array.from(root.querySelectorAll<HTMLElement>('.ghost'));
    return { fixture, root, change, ghosts };
  };

  afterEach(() => {
    if (original) Object.defineProperty(window, 'matchMedia', original);
    else delete (window as { matchMedia?: unknown }).matchMedia;
    TestBed.resetTestingModule();
  });

  it('keeps one listing whose text changes, with one inert copy of the previous text above it', () => {
    setMotion(true);
    const { root, change, ghosts } = render();
    const listing = root.querySelector('.cell pre');
    expect(ghosts()).toHaveLength(0);
    change('npm install b');
    expect(root.querySelector('.cell pre')).toBe(listing);
    expect(listing?.textContent).toBe('npm install b\n');
    expect(ghosts()).toHaveLength(1);
    const ghost = ghosts()[0]!;
    expect(ghost.getAttribute('aria-hidden')).toBe('true');
    expect(ghost.hasAttribute('inert')).toBe(true);
    expect(ghost.querySelector('pre')?.textContent).toBe('npm install a\n');
    // The copy follows the listing in the cell, so it lies above it.
    expect(ghost.previousElementSibling?.classList.contains('cell')).toBe(true);
    // A quick second change replaces the copy: never two.
    change('npm install c');
    expect(ghosts()).toHaveLength(1);
    expect(ghosts()[0]).not.toBe(ghost);
    expect(ghosts()[0]!.querySelector('pre')?.textContent).toBe('npm install b\n');
  });

  it('removes the copy when its fade ends, and not on an animation inside it', () => {
    setMotion(true);
    const { fixture, change, ghosts } = render();
    change('npm install b');
    const ghost = ghosts()[0]!;
    ghost.querySelector('pre')?.dispatchEvent(new Event('animationend', { bubbles: true }));
    fixture.detectChanges();
    expect(ghosts()).toHaveLength(1);
    ghost.dispatchEvent(new Event('animationend', { bubbles: true }));
    fixture.detectChanges();
    expect(ghosts()).toHaveLength(0);
  });

  it('makes no copy on first render, before the first change is live, or under reduced motion', () => {
    setMotion(true);
    const first = render();
    first.fixture.componentInstance.text.set('npm install b');
    first.fixture.detectChanges();
    expect(first.ghosts()).toHaveLength(0);
    TestBed.resetTestingModule();
    setMotion(false);
    const reduced = render();
    reduced.change('npm install b');
    expect(reduced.ghosts()).toHaveLength(0);
    expect(reduced.root.querySelectorAll('.cell pre')).toHaveLength(1);
  });
});
