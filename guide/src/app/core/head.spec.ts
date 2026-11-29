import { DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { HeadService, SOCIAL_NAMES, SOCIAL_PROPERTIES, absolute, metaDescription, socialTitle } from './head';

describe('HeadService', () => {
  let head: HeadService;
  let doc: Document;
  const content = (selector: string) => doc.head.querySelector(`meta[${selector}]`)?.getAttribute('content') ?? null;
  const social = () => [...SOCIAL_PROPERTIES.map((p) => `property="${p}"`), ...SOCIAL_NAMES.map((n) => `name="${n}"`)].filter((s) => doc.head.querySelector(`meta[${s}]`));

  beforeEach(() => {
    head = TestBed.inject(HeadService);
    doc = TestBed.inject(DOCUMENT);
  });

  it('writes the Open Graph and Twitter tags of a page, and removes them on a page without one', () => {
    head.set({ title: 'Button · Hawiyah', description: 'Button starts an action.', page: { lang: 'en', path: 'components/button' } });
    expect(content('property="og:title"')).toBe('Button');
    expect(content('property="og:description"')).toBe('Button starts an action.');
    expect(content('property="og:url"')).toBe(absolute('en/components/button/'));
    expect(content('property="og:url"')).toBe(doc.head.querySelector('link[rel="canonical"]')?.getAttribute('href'));
    expect(content('property="og:type"')).toBe('article');
    expect(content('property="og:site_name"')).toBe('Hawiyah');
    expect(content('property="og:locale"')).toBe('en_US');
    expect(content('property="og:locale:alternate"')).toBe('ar_SA');
    expect(content('name="twitter:card"')).toBe('summary');
    expect(content('name="twitter:title"')).toBe('Button');
    expect(doc.head.querySelector('meta[property="og:image"]')).toBeNull();

    head.set({ title: 'هوية · Hawiyah', description: 'وصف الصفحة.', page: { lang: 'ar', path: '' }, type: 'website', socialTitle: 'هوية' });
    expect(doc.head.querySelectorAll('meta[property="og:url"]')).toHaveLength(1);
    expect(content('property="og:url"')).toBe(absolute('ar/'));
    expect(content('property="og:type"')).toBe('website');
    expect(content('property="og:title"')).toBe('هوية');
    expect(content('property="og:site_name"')).toBe('هوية');
    expect(content('property="og:locale"')).toBe('ar_SA');

    head.set({ title: 'الصفحة غير موجودة · Page not found' });
    expect(social()).toEqual([]);
    expect(doc.head.querySelector('link[rel="canonical"]')).toBeNull();
  });

  it('writes one JSON-LD data block and removes it on the next set()', () => {
    head.set({ title: 'Hawiyah', description: 'd.', page: { lang: 'en', path: '' }, jsonLd: { '@type': 'SoftwareSourceCode', name: '</script>' } });
    const blocks = doc.head.querySelectorAll('script[type="application/ld+json"]');
    expect(blocks).toHaveLength(1);
    expect(blocks[0]?.textContent).not.toContain('</script>');
    expect(JSON.parse(blocks[0]?.textContent ?? '')).toEqual({ '@type': 'SoftwareSourceCode', name: '</script>' });
    head.set({ title: 'Components · Hawiyah', description: 'd.', page: { lang: 'en', path: 'components' } });
    expect(doc.head.querySelectorAll('script[type="application/ld+json"]')).toHaveLength(0);
  });
});

describe('metaDescription and socialTitle', () => {
  it('keeps the first sentence of a summary, never a part of one', () => {
    expect(metaDescription('Table presents data. It sits in a wrapper.')).toBe('Table presents data.');
    expect(metaDescription('يعرض الجدول البيانات؟ ثم   نص آخر.')).toBe('يعرض الجدول البيانات؟');
    expect(metaDescription('Version 0.3.0 of the packages. More.')).toBe('Version 0.3.0 of the packages.');
    expect(metaDescription('No sentence end')).toBe('No sentence end');
  });

  it('drops the trailing brand of a document title', () => {
    expect(socialTitle('Button reference · Hawiyah')).toBe('Button reference');
    expect(socialTitle('مرجع المكوّن: زر · هوية')).toBe('مرجع المكوّن: زر');
    expect(socialTitle('Hawiyah · UI components built to comply with the DGA Platforms Code')).toBe('Hawiyah · UI components built to comply with the DGA Platforms Code');
  });
});
