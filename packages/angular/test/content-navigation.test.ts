import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, vi } from 'vitest';
import { page } from './fixtures/page';
import { navigationLabel, nextFrames, sectionItems, testContentNavigation } from '../../core/test/fixtures/content-navigation.js';

beforeAll(() => { TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()); });
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

testContentNavigation(async ({ defaultOpen, ...given }) => {
  const opened: boolean[] = [], current: string[] = [];
  const { root, update, fixture } = page('<hw-content-navigation [label]="label" [items]="items" [showHeading]="showHeading" [updateHash]="updateHash" [collapsible]="collapsible" [(open)]="open" (openChange)="opened.push($event)" (currentChange)="current.push($event)" />',
    { label: navigationLabel, items: sectionItems, showHeading: true, updateHash: false, collapsible: false, open: defaultOpen ?? false, ...given, opened, current });
  const settled = async () => { await nextFrames(); await fixture.whenStable(); update(); }; TestBed.tick(); await settled();
  return { nav: root.querySelector<HTMLElement>('.hw-content-nav')!, opened, current, run: async step => { step(); await settled(); }, end: () => fixture.destroy(), update: async next => { update(next); await settled(); } };
});
