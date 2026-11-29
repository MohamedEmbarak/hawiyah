import { DOCUMENT, Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { LANGS, Lang } from '../i18n/text';
import { buildInfo } from './build-info';
import { pagePath } from './links';

export interface HeadData {
  /** The whole document title, already composed with ' · '. */
  readonly title: string;
  /** Plain text for meta description; omitted on the root and 404 documents. */
  readonly description?: string;
  /** Language and page path for canonical and hreflang links; omitted on the root and 404 documents. */
  readonly page?: { readonly lang: Lang; readonly path: string };
  /** og:type of the page: 'website' on the landing, 'article' (the default) elsewhere. */
  readonly type?: 'website' | 'article';
  /** og:title and twitter:title; by default the title without its trailing ' · Hawiyah' or ' · هوية'. */
  readonly socialTitle?: string;
  /** A schema.org object, written as one application/ld+json data block. */
  readonly jsonLd?: Readonly<Record<string, unknown>>;
}

const MARK = 'data-guide-head';

/** The Open Graph and Twitter tags that set() writes on a page with a description, and removes elsewhere. */
export const SOCIAL_PROPERTIES = ['og:title', 'og:description', 'og:url', 'og:type', 'og:site_name', 'og:locale', 'og:locale:alternate'] as const;
export const SOCIAL_NAMES = ['twitter:card', 'twitter:title', 'twitter:description'] as const;

const SITE_NAME: Record<Lang, string> = { en: 'Hawiyah', ar: 'هوية' };
const OG_LOCALE: Record<Lang, string> = { en: 'en_US', ar: 'ar_SA' };

/**
 * Writes the title, meta description, canonical link, hreflang alternates, the
 * Open Graph and Twitter tags and an optional JSON-LD data block through Title,
 * Meta and DOCUMENT, on the server and in the browser.
 */
@Injectable({ providedIn: 'root' })
export class HeadService {
  private readonly document = inject(DOCUMENT);
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);

  set(data: HeadData): void {
    this.title.setTitle(data.title);
    if (data.description) this.meta.updateTag({ name: 'description', content: data.description });
    else this.meta.removeTag("name='description'");
    for (const node of Array.from(this.document.head.querySelectorAll(`link[${MARK}], script[${MARK}]`))) node.remove();
    if (data.jsonLd) this.jsonLd(data.jsonLd);
    if (!data.page || !data.description) {
      for (const property of SOCIAL_PROPERTIES) this.meta.removeTag(`property='${property}'`);
      for (const name of SOCIAL_NAMES) this.meta.removeTag(`name='${name}'`);
    }
    if (!data.page) return;
    const { lang } = data.page;
    const path = pagePath(data.page.path);
    const canonical = absolute(`${lang}/${path}`);
    this.link('canonical', canonical);
    for (const other of LANGS) this.link('alternate', absolute(`${other}/${path}`), other);
    this.link('alternate', absolute(''), 'x-default');
    if (!data.description) return;
    const title = data.socialTitle ?? socialTitle(data.title);
    const alternate = LANGS.find((other) => other !== lang) ?? lang;
    const properties: Record<(typeof SOCIAL_PROPERTIES)[number], string> = {
      'og:title': title,
      'og:description': data.description,
      'og:url': canonical,
      'og:type': data.type ?? 'article',
      'og:site_name': SITE_NAME[lang],
      'og:locale': OG_LOCALE[lang],
      'og:locale:alternate': OG_LOCALE[alternate],
    };
    for (const property of SOCIAL_PROPERTIES) this.meta.updateTag({ property, content: properties[property] });
    const names: Record<(typeof SOCIAL_NAMES)[number], string> = { 'twitter:card': 'summary', 'twitter:title': title, 'twitter:description': data.description };
    for (const name of SOCIAL_NAMES) this.meta.updateTag({ name, content: names[name] });
  }

  private link(rel: string, href: string, hreflang?: string): void {
    const link = this.document.createElement('link');
    link.setAttribute('rel', rel);
    if (hreflang) link.setAttribute('hreflang', hreflang);
    link.setAttribute('href', href);
    link.setAttribute(MARK, '');
    this.document.head.appendChild(link);
  }

  private jsonLd(value: Readonly<Record<string, unknown>>): void {
    const script = this.document.createElement('script');
    script.setAttribute('type', 'application/ld+json');
    script.setAttribute(MARK, '');
    // '<' is escaped so that no text of the data can close the element.
    script.textContent = JSON.stringify(value).replace(/</g, '\\u003c');
    this.document.head.appendChild(script);
  }
}

/** Absolute address of a base-relative path: <siteOrigin><base><path>. */
export function absolute(path: string): string {
  return `${buildInfo.siteOrigin}${buildInfo.basePath}${path}`;
}

/** Joins title parts with the guide's separator. */
export function documentTitle(...parts: string[]): string {
  return parts.filter(Boolean).join(' · ');
}

/** The title of a page for social cards: the document title without its trailing brand part. */
export function socialTitle(title: string): string {
  return title.replace(/ · (?:Hawiyah|هوية)$/u, '');
}

/** A sentence ends with . ! ? or ؟ followed by white space or the end of the text (the rule of the content summaries). */
const FIRST_SENTENCE = /^.*?[.!?؟](?=\s|$)/su;

/**
 * The meta description of a page from its plain summary: the first sentence,
 * never a cut inside one. A summary with no sentence end is returned whole.
 */
export function metaDescription(text: string): string {
  const plain = text.replace(/\s+/g, ' ').trim();
  return FIRST_SENTENCE.exec(plain)?.[0] ?? plain;
}
