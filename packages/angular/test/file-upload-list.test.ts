import '@angular/compiler';
import { supplyText } from './fixtures/texts';
import { text } from './fixtures/application-text';
import { page } from './fixtures/page';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, expect, test, vi } from 'vitest';
import { HwFileUploadListComponent } from '@hawiyah/angular';
beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); });
// Shared behaviour is covered for the four adapters by tests/file-upload-list.test.ts.
test('[ful-buttons] shows and hides the buttons as listeners come and go', () => {
  const fixture = TestBed.createComponent(HwFileUploadListComponent); supplyText(fixture, text.fileUploadList);
  fixture.componentRef.setInput('files', [{id:'a',name:'document.pdf',status:'error'}]); fixture.detectChanges();
  const node = fixture.nativeElement as HTMLElement; expect(node.querySelector('button')).toBeNull(); expect(node.querySelector('ul')!.hasAttribute('tabindex')).toBe(false);
  const removed = vi.fn(), retried = vi.fn(); const first = fixture.componentInstance.removed.subscribe(removed), second = fixture.componentInstance.retried.subscribe(retried); fixture.detectChanges();
  node.querySelector<HTMLElement>('[data-hw-remove]')!.click(); node.querySelector<HTMLElement>('[data-hw-retry]')!.click(); fixture.detectChanges();
  expect(removed.mock.calls).toEqual([['a']]); expect(retried.mock.calls).toEqual([['a']]); expect(node.querySelectorAll('li')).toHaveLength(1);
  first.unsubscribe(); second.unsubscribe(); fixture.detectChanges(); expect(node.querySelector('button')).toBeNull();
});
test('[ful-markup] takes the name of the list from the host, which does not keep it', () => {
  const { root } = page('<h2 id="uploads">Uploads</h2><hw-file-upload-list aria-labelledby="uploads" [files]="[]" />'); const host = root.querySelector('hw-file-upload-list')!, list = root.querySelector('ul')!;
  expect(host.hasAttribute('aria-labelledby')).toBe(false); expect(list.getAttribute('aria-labelledby')).toBe('uploads'); expect(list.hasAttribute('aria-label')).toBe(false);
});
