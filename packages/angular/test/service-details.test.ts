import '@angular/compiler';
import './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, expect, it } from 'vitest';
import { authored, comparable } from '../../core/test/fixtures/comparable-markup.js';
import { columnsHtml, more, service, todayHtml } from '../../core/test/fixtures/service-details.js';
import { page } from './fixtures/page';
import { missingTextWarnings } from './fixtures/texts';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); });

const today = '[title]="title" [description]="description" [metadata]="metadata" [requirements]="requirements" [requirementsLabel]="requirementsLabel"';
const parts = '[steps]="steps" [stepsLabel]="stepsLabel" [documents]="documents" [documentsLabel]="documentsLabel" [metadataLabel]="metadataLabel"';
const regions = '<button hwServiceAction type="button">Start</button><a hwServiceFaq href="/faq">Questions</a><p hwServiceContact>Call 19900</p><p>More</p>';
const article = (root: HTMLElement, at = 0) => root.querySelectorAll('hw-service-details > article')[at]!;

it('[service-details-today] without the new inputs the markup is the one of before', () => {
  const { root } = page(`<hw-service-details ${today}><button hwServiceAction type="button">Start</button><p>More</p></hw-service-details>`, { ...service });
  expect(comparable(article(root))).toBe(authored(todayHtml));
});
it('[service-details-markup] steps, requirements, documents and the content, then the card with the facts, contact, faq and action', () => {
  const { root } = page(`<hw-service-details ${today} ${parts}>${regions}</hw-service-details>`, { ...service, ...more });
  expect(comparable(article(root))).toBe(authored(columnsHtml));
});
it('[service-details-parts] each new input alone brings the card, and what is empty is hidden by :empty', () => {
  const { root } = page(`<hw-service-details title="Permit" [steps]="steps" stepsLabel="Steps" /><hw-service-details title="Permit" [documents]="documents" documentsLabel="Documents" /><hw-service-details title="Permit" [metadata]="metadata" metadataLabel="Details" />
    <hw-service-details title="Permit" metadataLabel="Details"><p hwServiceContact>Call</p></hw-service-details><hw-service-details title="Permit" [steps]="[]" stepsLabel="Steps" [metadata]="metadata"><p hwServiceContact>Call</p></hw-service-details>`, { ...service, ...more });
  const layout = (at: number) => [article(root, at).getAttribute('data-layout'), article(root, at).querySelectorAll('.hw-service-main > *').length, article(root, at).querySelector('aside')?.children.length ?? 0];
  expect([0, 1, 2, 3, 4].map(layout)).toEqual([['columns', 1, 0], ['columns', 1, 0], ['columns', 0, 2], ['columns', 0, 2], [null, 0, 0]]);
  expect(article(root, 0).querySelector('aside')!.matches(':empty')).toBe(true); expect(article(root, 2).querySelector('.hw-service-main')!.matches(':empty')).toBe(true);
  // Without the card the content of a region stays on the page, before the footer.
  expect([...article(root, 4).children].map(child => child.localName)).toEqual(['header', 'dl', 'p', 'footer']);
});
it('[service-details-parts] an input that comes later brings the card and keeps the projected elements', () => {
  const { root, update } = page<{ label: string }>(`<hw-service-details title="Permit" [metadata]="[{term: 'Fee', description: 'None'}]" [metadataLabel]="label">${regions}</hw-service-details>`, { label: '' });
  const button = root.querySelector('button')!; expect(button.parentElement!.localName).toBe('footer');
  update({ label: 'Details' }); expect(button.parentElement!.localName).toBe('aside'); expect([...button.parentElement!.children].map(child => child.localName)).toEqual(['h3', 'dl', 'p', 'a', 'button']);
  update({ label: '' }); expect(button.parentElement!.localName).toBe('footer'); expect([...article(root).children].map(child => child.localName)).toEqual(['header', 'dl', 'p', 'p', 'a', 'footer']);
});
it('[service-details-level] the headings of the parts are one level below the title', () => {
  const { root, update } = page<{ level: number }>(`<hw-service-details ${today} ${parts} [headingLevel]="level" />`, { ...service, ...more, level: 2 });
  const levels = () => [...root.querySelectorAll('h1, h2, h3, h4, h5, h6')].map(heading => heading.localName).join(' ');
  expect(levels()).toBe('h2 h3 h3 h3 h3'); update({ level: 1 }); expect(levels()).toBe('h1 h2 h2 h2 h2'); update({ level: 4 }); expect(levels()).toBe('h4 h5 h5 h5 h5'); update({ level: 6 }); expect(levels()).toBe('h6 h6 h6 h6 h6');
});
it('[service-details-texts] a list without its heading, and the card of the facts without its own, warn once', () => {
  const messages = missingTextWarnings();
  const { root } = page('<hw-service-details title="Permit" [steps]="steps" [documents]="documents" [metadata]="metadata" /><hw-service-details title="Permit" [steps]="steps" />', { ...service, ...more });
  expect(root.querySelectorAll('h3, [aria-labelledby]')).toHaveLength(0); expect(messages).toHaveLength(3);
  for (const name of ['stepsLabel', 'documentsLabel', 'metadataLabel']) expect(messages.filter(message => message.includes(`"${name}"`))).toHaveLength(1);
});
it('[service-details-items] stepTemplate and documentTemplate display an entry in its list item', () => {
  const { root } = page(`<ng-template #step let-item let-index="index"><em>{{ index }}: {{ item.title ?? item.content ?? item }}</em></ng-template><ng-template #file let-item let-index="index"><em>{{ index }}: {{ item.label }}</em></ng-template>
    <hw-service-details ${today} ${parts} [stepTemplate]="step" [documentTemplate]="file" />`, { ...service, ...more });
  const items = (list: string) => [...root.querySelectorAll(`${list} > li > em`)].map(item => item.textContent);
  expect(items('.hw-service-steps')).toEqual(['0: Fill in the form', '1: Pay the fee', '2: Wait for the answer']); expect(items('.hw-service-documents')).toEqual(['0: Application form', '1: Copy of the deed', '2: Plan']);
});
