import '@angular/compiler';
import './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { HwAccordionComponent } from '@hawiyah/angular';
import { accordionCases, accordionItems, accordionMarkupCases, type MountAccordion } from '../../core/test/fixtures/accordion';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); });

it('preserves native user toggles with open:false and synchronizes changed inputs', () => {
  const fixture = TestBed.createComponent(HwAccordionComponent);
  fixture.componentRef.setInput('items', [{ value: 'one', title: 'Heading', content: 'Body', open: false }]);
  fixture.detectChanges();
  const changed = vi.fn(); fixture.componentInstance.expandedChange.subscribe(changed);
  const details = fixture.nativeElement.querySelector('details') as HTMLDetailsElement;
  details.querySelector('summary')!.click(); fixture.detectChanges();
  expect(details.open).toBe(true); expect(changed).toHaveBeenCalledExactlyOnceWith(['one']);
  details.dispatchEvent(new Event('toggle')); expect(changed).toHaveBeenCalledOnce();
  fixture.componentRef.setInput('expanded', ['one']); fixture.detectChanges();
  fixture.componentRef.setInput('expanded', []); fixture.detectChanges();
  expect(details.open).toBe(false);
  expect(details.querySelector('.hw-accordion-content')!.hasAttribute('inert')).toBe(true);
  expect(changed).toHaveBeenCalledOnce();
});

it('coordinates exclusive peers without duplicate delayed toggle events', () => {
  const fixture = TestBed.createComponent(HwAccordionComponent);
  fixture.componentRef.setInput('exclusive', true);
  fixture.componentRef.setInput('items', [{ value: 'one', title: 'First', content: 'A', open: true }, { value: 'two', title: 'Second', content: 'B' }]);
  fixture.detectChanges();
  const changed = vi.fn(); fixture.componentInstance.expandedChange.subscribe(changed);
  const details = [...fixture.nativeElement.querySelectorAll('details')] as HTMLDetailsElement[];
  details[1]!.querySelector('summary')!.click(); fixture.detectChanges();
  expect(details.map(item => item.open)).toEqual([false, true]);
  details.forEach(item => item.dispatchEvent(new Event('toggle')));
  expect(changed.mock.calls).toEqual([[['two']]]);
});

const mount: MountAccordion = async props => {
  const fixture = TestBed.createComponent(HwAccordionComponent); document.body.append(fixture.nativeElement);
  const changes: string[][] = []; fixture.componentInstance.expandedChange.subscribe(next => changes.push(next));
  const update = async (next: object) => { for (const [name, value] of Object.entries(next)) fixture.componentRef.setInput(name, value); fixture.detectChanges(); };
  await update({ items: accordionItems, ...props });
  return { root: fixture.nativeElement.querySelector('.hw-accordion') as HTMLElement, changes, act: async run => { run(); fixture.detectChanges(); }, update };
};
accordionCases(mount);
accordionMarkupCases(mount);
