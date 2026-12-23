import './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { page } from './fixtures/page';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); });

const texts = 'label="Website information" detailsLabel="How to verify" domainLabel="Check the domain" domainDescription="Matches the official domain" httpsLabel="Check HTTPS" httpsDescription="Starts with HTTPS"';

// Platforms Code checklist row 46: up to two secondary elements beside the stamp, outside the disclosure so they stay visible.
describe('SiteVerification actions', () => {
  it('projects content marked hwVerificationActions after the disclosure, outside it', () => {
    const { root } = page(`<hw-site-verification ${texts}><a hwVerificationActions href="/share">Share</a><a hwVerificationActions href="/accessibility">Accessibility tools</a><p id="inside">More</p></hw-site-verification>`);
    const aside = root.querySelector('aside.hw-site-verification')!, region = aside.querySelector(':scope > .hw-verification-actions')!;
    expect([...aside.children].map(child => child.localName)).toEqual(['details', 'div']);
    expect([...region.querySelectorAll('a')].map(link => link.getAttribute('href'))).toEqual(['/share', '/accessibility']);
    expect(aside.querySelector('details .hw-verification-actions, details a[hwVerificationActions]')).toBeNull();
    // Other content still goes inside the disclosure.
    expect(aside.querySelector('details #inside')).not.toBeNull();
  });

  it('leaves the region empty, so the stylesheet hides it, when nothing is projected', () => {
    const { root } = page(`<hw-site-verification ${texts} />`);
    const region = root.querySelector('.hw-verification-actions')!;
    expect(region.children).toHaveLength(0); expect(region.textContent).toBe('');
    expect([...region.childNodes].every(node => node.nodeType === Node.COMMENT_NODE)).toBe(true);
  });
});

it('[SITE-VERIFICATION-01] SiteVerification reads its two boolean inputs as attributes too: open alone opens it, registrationExternal="false" is a link in the same window', () => {
  const link = 'registrationHref="/registration" registrationLabel="Registered with the authority" externalLabel="opens in a new window"';
  const { root } = page(`<hw-site-verification ${texts} ${link} open registrationExternal="false" /><hw-site-verification ${texts} ${link} />`);
  const [first, second] = [...root.querySelectorAll('hw-site-verification')].map(host => [host.querySelector('details')!.open, host.querySelector('.hw-verification-registration a')!.getAttribute('target')]);
  expect(first).toEqual([true, null]); expect(second).toEqual([false, '_blank']);
});
