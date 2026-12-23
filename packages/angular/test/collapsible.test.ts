import '@angular/compiler';
import './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, expect, it } from 'vitest';
import { collapsibleCases, collapsibleText } from '../../core/test/fixtures/collapsible';
import { page } from './fixtures/page';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); });

collapsibleCases(async props => {
  const changes: boolean[] = [];
  const { root, fixture, update } = page(`<hw-collapsible label="${collapsibleText.label}" [(open)]="open" (openChange)="changes.push($event)" [disabled]="disabled">${collapsibleText.content}</hw-collapsible>`, { open: false, disabled: false, ...props, changes });
  return { root: root.querySelector('details')!, changes, act: async run => { run(); fixture.detectChanges(); }, update: async next => { update(next); } };
});

it('[collapsible-motion] an application that writes the old value back in (openChange) keeps the part closed', () => {
  const heard: boolean[] = [];
  const { root, fixture } = page(`<hw-collapsible #part label="Requirements" (openChange)="heard.push($event); part.open = false">Text</hw-collapsible>`, { heard });
  const details = root.querySelector('details')!; details.querySelector('summary')!.click(); fixture.detectChanges();
  expect(heard).toEqual([true]); expect(details.open).toBe(false); expect(details.querySelector('summary')!.getAttribute('aria-expanded')).toBe('false');
});
