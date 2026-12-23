// @vitest-environment node
import '@angular/compiler';
import { Component, inject, InjectionToken, PendingTasks, signal } from '@angular/core';
import type { ApplicationConfig, OnInit } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { expect, it } from 'vitest';
import { HwAlertComponent, HwCalendarComponent, HwPaginationComponent, provideHawiyah } from '@hawiyah/angular';
import { getCalendarMonth } from '@hawiyah/core';
import { arabic, english } from '../../core/test/fixtures/common-texts';

/** What a server knows of one request: here its language, and the answer of a data source it waits for. */
const REQUEST_LANGUAGE = new InjectionToken<'en' | 'ar'>('REQUEST_LANGUAGE'), DATA = new InjectionToken<Promise<void>>('DATA');
// One configuration for every request, as an application has it. The texts are chosen when a request is rendered.
const configuration: ApplicationConfig = { providers: [
  provideServerRendering(),
  provideHawiyah(() => { const language = inject(REQUEST_LANGUAGE); return { texts: language === 'ar' ? arabic : english, locale: language === 'ar' ? 'ar-SA' : 'en-GB' }; }),
] };

class Page implements OnInit {
  readonly ready = signal(false); private readonly data = inject(DATA); private readonly tasks = inject(PendingTasks);
  ngOnInit(): void { const done = this.tasks.add(); void this.data.then(() => { this.ready.set(true); done(); }); }
}
Component({ selector: 'app-root', imports: [HwAlertComponent, HwCalendarComponent, HwPaginationComponent], template: `<hw-alert (dismissed)="ready()">a</hw-alert>@if (ready()) {<hw-pagination label="p" [totalPages]="3" /><hw-calendar label="c" value="2026-03-15" />}` })(Page);

const request = (language: 'en' | 'ar', data: Promise<void>) => renderApplication(
  context => bootstrapApplication(Page, { providers: [...configuration.providers, { provide: REQUEST_LANGUAGE, useValue: language }, { provide: DATA, useValue: data }] }, context),
  { document: '<html><body><app-root></app-root></body></html>', url: 'http://localhost/', allowedHosts: ['localhost'] });
const gate = () => { let open!: () => void; const wait = new Promise<void>(done => { open = done; }); return { wait, open }; };

it('[angular-provider-requests] keeps two requests that are rendered at the same time apart', async () => {
  const first = gate(), second = gate();
  const answers = Promise.all([request('en', first.wait), request('ar', second.wait)]);
  await new Promise(done => setTimeout(done, 50)); second.open(); await new Promise(done => setTimeout(done, 50)); first.open();
  const [one, two] = await answers;
  for (const [html, own, other, locale] of [[one, english, arabic, 'en-GB'], [two, arabic, english, 'ar-SA']] as const) {
    for (const key of ['closeLabel', 'nextLabel'] as const) { expect(html).toContain(`aria-label="${own[key]}"`); expect(html).not.toContain(`aria-label="${other[key]}"`); }
    expect(html).toContain(getCalendarMonth({ month: '2026-03-15', locale, calendar: 'gregory', fixedWeeks: true }).label);
  }
});
