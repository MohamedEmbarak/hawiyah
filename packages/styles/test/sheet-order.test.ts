import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';
import { sheets } from './cascade';

/** The sheets that must stand after a sheet: both have rules of the same weight for one element, and the later sheet decides. */
const later: Record<string, string> = {
  button: 'carousel data-table date-picker menu pagination portal-header search-field',
  'button-group': 'control-states',
  calendar: 'button',
  card: 'summary-card',
  dialog: 'drawer',
  feedback: 'field-control',
  field: 'file-dropzone file-upload multi-select range-slider rating',
  'field-control': 'date-fields date-picker search-field select textarea',
  'file-upload': 'field-control',
  icons: 'portal-footer',
  link: 'error-summary summary-list',
  meter: 'progress',
  'navigation-drawer': 'side-navigation',
  'navigation-row': 'navigation-drawer side-navigation',
  panel: 'menu',
  'password-field': 'button',
  'portal-header': 'link',
  'service-card': 'card',
  slider: 'range-slider',
  stepper: 'step-progress',
  switch: 'choice-control',
  'toggle-group': 'button',
  toolbar: 'results-view',
};
const names = sheets.map(sheet => sheet.slice(0, -4));

it('joins every sheet once', () => {
  const files = readdirSync(resolve(import.meta.dirname, '../src/components')).filter(file => file.endsWith('.css')).map(file => file.slice(0, -4));
  expect(names.filter((name, index) => names.indexOf(name) !== index)).toEqual([]);
  expect(files.filter(name => !names.includes(name))).toEqual([]);
});
it('keeps the order that decides between two sheets', () => {
  const wrong = Object.entries(later).flatMap(([first, list]) => list.split(' ').filter(second => names.indexOf(second) < names.indexOf(first)).map(second => `${second}.css stands before ${first}.css`));
  expect(wrong).toEqual([]);
});
