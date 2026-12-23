import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Component } from '@angular/core';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { HwTreeViewComponent } from '@hawiyah/angular';
import { page } from './fixtures/page';
import { lineOf, rowOf, testTreeView, treeOf, treeTexts } from '../../core/test/fixtures/tree-view.js';

beforeAll(() => { TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()); });
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); vi.restoreAllMocks(); });
const texts = Object.entries(treeTexts).map(([name, text]) => `${name}="${text}"`).join(' '), key = (target: Element, name: string) => { target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true })); };

testTreeView(async ({ all: _all, retry, value, ...given }) => {
  const values: unknown[] = [], opened: string[][] = [], retries: string[] = [];
  const { root, update, fixture } = page<Record<string, unknown>>(`<form><hw-tree-view ${texts} [items]="items" [multiple]="multiple" [cascade]="cascade" [disabled]="disabled" [name]="name" [(value)]="value" (valueChange)="values.push($event)" [(expanded)]="expanded" (expandedChange)="opened.push($event)" ${retry ? '(retried)="retries.push($event)"' : ''} /></form>`,
    { multiple: false, cascade: true, disabled: false, name: '', expanded: [], ...given, value: value ?? (given.multiple ? [] : ''), values, opened, retries });
  const settled = async () => { await Promise.resolve(); await fixture.whenStable(); update(); };
  return { tree: root.querySelector<HTMLElement>('ul')!, values, opened, retries, update: async ({ all: _shown, retry: _retry, ...next }) => { update(next); await settled(); }, run: async step => { step(); await settled(); } };
});

it('[tree-node-content] itemTemplate displays a node, with its place and its state, and type-ahead still reads the label', () => {
  const view = page(`<ng-template #shown let-item let-index="index" let-level="level" let-expanded="expanded" let-selected="selected"><b>Page {{ item.label }}</b>{{ index }} {{ level }} {{ expanded }} {{ selected }}</ng-template><hw-tree-view ${texts} [items]="items" [expanded]="['a']" value="c" [itemTemplate]="shown" /><hw-tree-view ${texts} multiple [items]="items" [value]="['b']" [itemTemplate]="shown" />`, { items: treeOf('a(b c) d-') });
  const rows = [...view.root.querySelectorAll<HTMLElement>('hw-tree-view:first-of-type [role=treeitem]')], nameOf = (row: HTMLElement) => document.getElementById(row.getAttribute('aria-labelledby')!)!;
  expect(rows.map(row => nameOf(row).textContent)).toEqual(['Page A0 1 true false', 'Page B0 2 false false', 'Page C1 2 false true', 'Page D1 1 false false']); expect(nameOf(rows[0]!).querySelector('b')!.textContent).toBe('Page A'); expect(rows[0]!.querySelector('button')!.getAttribute('aria-label')).toBe('Close A');
  rows[0]!.focus(); key(rows[0]!, 'd'); expect(document.activeElement).toBe(rows[3]);
  // A branch with some checked nodes is not selected.
  expect(nameOf(view.root.querySelector<HTMLElement>('hw-tree-view:last-of-type [aria-checked=mixed]')!).textContent).toBe('Page A0 1 false false');
});

it('[tree-multiple-selection] Angular Forms hold a list, null empties it, and the focus stays where the application puts it', () => {
  class Host { items = treeOf('a(b c) d'); control = new FormControl<string[] | null>(['b']); model: string[] = ['d']; changed = vi.fn(() => document.querySelector<HTMLElement>('#next')!.focus()); }
  Component({ standalone: true, imports: [HwTreeViewComponent, FormsModule, ReactiveFormsModule], template: `<button id="next">Next</button><hw-tree-view ${texts} multiple [items]="items" [expanded]="['a']" [formControl]="control" (valueChange)="changed()" /><hw-tree-view ${texts} multiple [items]="items" [(ngModel)]="model" />` })(Host);
  const fixture = TestBed.createComponent(Host), { control, changed } = fixture.componentInstance; document.body.append(fixture.nativeElement); fixture.detectChanges();
  const tree = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('ul')!, show = () => { fixture.changeDetectorRef.markForCheck(); fixture.detectChanges(); return lineOf(tree); };
  expect(show()).toBe('a~ b+ c- d-'); rowOf(tree, 'c').click(); expect([show(), control.value, changed.mock.calls.length, document.activeElement!.id]).toEqual(['a+ b+ c+ d-', ['a', 'b', 'c'], 1, 'next']);
  control.reset(); expect([show(), changed.mock.calls.length]).toEqual(['a- b- c- d-', 1]); rowOf(tree, 'd').click(); expect(control.value).toEqual(['d']); control.disable(); show(); rowOf(tree, 'a').click(); expect(control.value).toEqual(['d']);
});

it('[tree-async-children] the texts of children that load are asked for with the first such node, and the other try with its listener', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}), missing = () => warn.mock.calls.map(([message]) => /requires "(\w+)"(?: when (.*?))?\./.exec(String(message))!.slice(1)), some = 'label="Sections" emptyMessage="None" getExpandLabel="Open {label}" getCollapseLabel="Close {label}"', again = () => {};
  page(`<hw-tree-view ${some} [items]="items" (retried)="again()" />`, { items: treeOf('a(b)'), again }); expect(missing()).toEqual([]);
  page(`<hw-tree-view ${some} [items]="items" />`, { items: [{ id: 'a', label: 'A', hasChildren: true }] }); expect(missing()).toEqual([['loadingMessage', 'a node has hasChildren or status'], ['errorMessage', 'a node has hasChildren or status']]);
  warn.mockClear(); page(`<hw-tree-view ${some} [items]="items" (retried)="again()" />`, { items: [{ id: 'a', label: 'A', children: [{ id: 'b', label: 'B', status: 'error' }] }], again }); expect(missing()).toEqual([['retryLabel', 'a (retried) listener is bound']]);
});
