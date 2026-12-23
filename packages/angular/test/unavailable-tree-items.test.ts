import '@angular/compiler';
import './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll } from 'vitest';
import { page } from './fixtures/page';
import { openBranches, testUnavailableTreeItems, treeItems } from '../../core/test/fixtures/unavailable-tree-items';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); });

testUnavailableTreeItems(async ({ disabled = false }) => {
  const chosen: string[] = [], opened: string[][] = [], view = page('<hw-tree-view label="Files" [items]="items" [expanded]="expanded" [disabled]="disabled" getExpandLabel="Open {label}" getCollapseLabel="Close {label}" (valueChange)="chosen.push($event)" (expandedChange)="opened.push($event)" />', { items: treeItems, expanded: openBranches, disabled, chosen, opened });
  return { container: view.root, chosen, opened, run: async step => { step(); view.update(); } };
});
