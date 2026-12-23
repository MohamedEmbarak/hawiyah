// button-ground: Button and IconButton on coloured grounds. Every variant, a pressed one, an icon alone and an unavailable one
// on the primary colour, with a card of its own on it, and on an inverse ground, which names its own colour for them.
import { Component } from '@angular/core';
import { HwButtonComponent, HwIconButtonComponent } from '@hawiyah/angular';
import { h as vh } from 'vue';
import { h, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';
import { buttonMarkup, buttonTemplate, type ButtonShape } from '../shared/button-markup';
import { mountButtons, reactButton, vueButton } from '../shared/button-nodes';
import { markupRow, reactRow, vueRow, type Shown } from '../shared/look';

const variants = ['primary', 'default', 'danger', 'outline-danger', 'ghost-danger', 'light', 'secondary', 'outline', 'ghost', 'soft', 'link', 'outline-white'];
function scenes({ t }: FixtureContext) {
  const save = t('Save', 'حفظ');
  const coloured: Shown<ButtonShape> = [
    ...variants.map((variant) => [`on-${variant}`, { variant, text: save }] as const),
    ['on-pressed', { variant: 'outline', pressed: true, text: t('Pin', 'تثبيت') }], ['on-alone', { label: t('Search', 'بحث'), icon: 'search-01' }], ['on-disabled', { variant: 'secondary', disabled: true, text: save }],
  ];
  return { coloured, card: [['on-card', { variant: 'outline', text: save }]] as Shown<ButtonShape> };
}
const grounds = {
  primary: { padding: '1rem', background: 'var(--hw-color-primary)', color: 'var(--hw-color-on-primary)' },
  card: { padding: '1rem', background: 'var(--hw-color-surface)', color: 'var(--hw-color-text)' },
  inverse: { '--hw-on-color': 'var(--hw-color-on-inverse)', padding: '1rem', background: 'var(--hw-color-inverse)', color: 'var(--hw-color-on-inverse)' },
};
/** Static markup and the Angular template; `draw` writes one button. */
function page(context: FixtureContext, draw: (shape: ButtonShape) => string): string {
  const { coloured, card } = scenes(context), row = (shown: Shown<ButtonShape>) => markupRow(shown.map(([name, shape]) => [name, draw(shape)] as const));
  const style = (ground: keyof typeof grounds) => Object.entries(grounds[ground]).map(([name, value]) => `${name}: ${value}`).join('; ');
  return `<div data-ground="primary" data-on-color="true" style="${style('primary')}">${row(coloured)}<div data-on-color="false" style="${style('card')}">${row(card)}</div></div><div data-ground="inverse" data-on-color="true" style="${style('inverse')}">${row(coloured)}</div>`;
}

const fixture: FixtureCase = {
  vanilla: (root, context) => mountButtons(root, page(context, buttonMarkup)),
  react(root, context) {
    const { coloured, card } = scenes(context), row = (shown: Shown<ButtonShape>) => reactRow(shown.map(([name, shape]) => [name, reactButton(shape)] as const));
    return mountReact(root, h('div', null,
      h('div', { 'data-ground': 'primary', 'data-on-color': 'true', style: grounds.primary }, row(coloured), h('div', { 'data-on-color': 'false', style: grounds.card }, row(card))),
      h('div', { 'data-ground': 'inverse', 'data-on-color': 'true', style: grounds.inverse as React.CSSProperties }, row(coloured))));
  },
  vue(root, context) {
    const { coloured, card } = scenes(context), row = (shown: Shown<ButtonShape>) => vueRow(shown.map(([name, shape]) => [name, vueButton(shape)] as const));
    return mountVue(root, { render: () => vh('div', [
      vh('div', { 'data-ground': 'primary', 'data-on-color': 'true', style: grounds.primary }, [row(coloured), vh('div', { 'data-on-color': 'false', style: grounds.card }, [row(card)])]),
      vh('div', { 'data-ground': 'inverse', 'data-on-color': 'true', style: grounds.inverse }, [row(coloured)]),
    ]) });
  },
  angular(root, context) {
    @Component({ selector: 'fixture-button-ground', standalone: true, imports: [HwButtonComponent, HwIconButtonComponent], template: page(context, (shape) => buttonTemplate(shape)) })
    class Fixture {}
    return mountAngular(root, Fixture);
  },
};
export default fixture;
