// @vitest-environment jsdom
import '@angular/compiler';
import './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, expect, it } from 'vitest';
import { badgeMarkup, contentMarkup } from '../../core/test/fixtures/content-markup';
import { page } from './fixtures/page';
import { missingTextWarnings } from './fixtures/texts';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); });
const markup = (template: string) => contentMarkup(page(template, {}).root.querySelector('hw-badge')!);

it('[BADGE-05] an icon stands before or after the text and is hidden from a screen reader; without one the markup is what it was', () => {
  expect(markup('<hw-badge tone="success" icon="checkmark-circle-02">Verified</hw-badge>')).toBe(badgeMarkup.before);
  expect(markup('<hw-badge tone="primary" variant="outline" iconEnd="link-square-02">Opens the municipality site</hw-badge>')).toBe(badgeMarkup.after);
  expect(markup('<hw-badge>Draft</hw-badge>')).toBe(badgeMarkup.plain);
});
it('[BADGE-06] an icon without words is reported once', () => {
  const warnings = missingTextWarnings(); page('<hw-badge icon="checkmark-circle-02" />', {}); page('<hw-badge icon="alert-02">{{ " " }}</hw-badge>', {});
  expect(warnings).toEqual([expect.stringMatching(/^Hawiyah: hw-badge has an icon and no text/)]);
});
