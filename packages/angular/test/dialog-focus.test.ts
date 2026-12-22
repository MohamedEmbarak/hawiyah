import '@angular/compiler';
import './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, beforeEach, expect, it } from 'vitest';
import { HwDialogComponent, HwDrawerComponent } from '@hawiyah/angular';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
let opener: HTMLButtonElement; let field: HTMLInputElement;
// As in a browser, closing returns focus at once and the close event follows in a later task.
beforeEach(() => {
  const before = new WeakMap<HTMLDialogElement, HTMLElement>();
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value(this: HTMLDialogElement) { before.set(this, document.activeElement as HTMLElement); this.open = true; this.querySelector('button')!.focus(); } });
  Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value(this: HTMLDialogElement) { this.open = false; before.get(this)?.focus(); setTimeout(() => this.dispatchEvent(new Event('close'))); } });
  opener = document.createElement('button'); field = document.createElement('input'); document.body.append(opener, field);
});
afterEach(() => { TestBed.resetTestingModule(); opener.remove(); field.remove(); });
const settled = () => new Promise(resolve => setTimeout(resolve, 5));

for (const Component of [HwDialogComponent, HwDrawerComponent]) {
  const create = () => {
    const fixture = TestBed.createComponent(Component); fixture.componentRef.setInput('title', 'Review'); fixture.componentRef.setInput('closeLabel', 'Close'); fixture.detectChanges();
    return { fixture, dialog: fixture.nativeElement.querySelector('dialog') as HTMLDialogElement };
  };

  it(`[dialog-focus] a closed ${Component.name} returns focus to the button that opened it, focused or not`, async () => {
    const { fixture, dialog } = create();
    opener.focus(); fixture.componentInstance.show(opener); dialog.close(); await settled(); expect(document.activeElement).toBe(opener);
    // Safari does not focus a button that is clicked.
    opener.blur(); fixture.componentInstance.show(opener); fixture.componentInstance.close(); await settled(); expect(document.activeElement).toBe(opener);
    field.focus(); fixture.componentInstance.show(opener); dialog.close(); await settled(); expect(document.activeElement).toBe(opener);
  });

  it(`[dialog-reopen] ${Component.name} that opens again before the close event arrives stays open`, async () => {
    const { fixture, dialog } = create(); const asked: boolean[] = [], open = (value: boolean) => { fixture.componentRef.setInput('open', value); fixture.detectChanges(); };
    fixture.componentInstance.openChange.subscribe(value => asked.push(value));
    open(true); expect(dialog.open).toBe(true);
    open(false); expect(dialog.open).toBe(false);
    open(true); expect(dialog.open).toBe(true);
    await settled(); expect(dialog.open).toBe(true); expect(asked).toEqual([]);
    dialog.close(); await settled(); expect(dialog.open).toBe(false); expect(asked).toEqual([false]);
  });

  it(`[dialog-focus] focus that moves on before the close event of ${Component.name} arrives stays`, async () => {
    const { fixture, dialog } = create();
    opener.focus(); fixture.componentInstance.show(opener); dialog.close(); field.focus(); await settled(); expect(document.activeElement).toBe(field);
  });

  it(`[dialog-focus] removing an open ${Component.name} returns focus to the button that opened it`, () => {
    const { fixture } = create();
    opener.focus(); fixture.componentInstance.show(opener); expect(document.activeElement).not.toBe(opener);
    fixture.destroy(); expect(document.activeElement).toBe(opener);
  });
}
