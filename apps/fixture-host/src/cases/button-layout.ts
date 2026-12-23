// button-layout: where buttons stand. A form, an Inline and the footer of a card, each with a button as wide as they are, one
// of them on a phone alone. Groups of three buttons: that stack on a phone, that wrap, that are joined, that are joined and
// stay a row because their words are short, and that stand below each other everywhere; and three joined icon buttons.
import { Component } from '@angular/core';
import { HwButtonComponent, HwButtonGroupComponent, HwCardComponent, HwIconButtonComponent, HwInlineComponent } from '@hawiyah/angular';
import { ButtonGroup, Card, Inline } from '@hawiyah/react';
import { ButtonGroup as VueButtonGroup, Card as VueCard, Inline as VueInline } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';
import { buttonMarkup, buttonTemplate, type ButtonShape } from '../shared/button-markup';
import { reactButton, vueButton } from '../shared/button-nodes';

type GroupShape = Readonly<Record<string, string>>;
const groups: readonly (readonly [string, GroupShape, 'text' | 'short' | 'icons'])[] = [
  ['stack', { narrowLayout: 'stack' }, 'text'], ['wrap', {}, 'text'], ['joined', { variant: 'attached' }, 'text'], ['joined-row', { variant: 'attached', orientation: 'horizontal', size: 'sm' }, 'short'],
  ['column', { orientation: 'vertical' }, 'text'], ['icons', { variant: 'attached' }, 'icons'], ['icons-stack', { variant: 'attached', narrowLayout: 'stack' }, 'icons'],
];
function parts(t: FixtureContext['t']) {
  const send = t('Send the request', 'إرسال الطلب'), draft = t('Save a draft', 'حفظ مسودة'), cancel = t('Cancel', 'إلغاء');
  return {
    name: t('Reference', 'المرجع'), group: t('Request actions', 'إجراءات الطلب'), body: t('The request has three documents.', 'يتضمن الطلب ثلاث وثائق.'),
    form: { type: 'submit', fullWidth: true, text: send }, inline: [{ fullWidth: 'narrow', icon: 'upload-01', text: send }, { variant: 'secondary', text: cancel }], card: { variant: 'secondary', fullWidth: true, iconEnd: 'arrow-right-01', text: draft },
    text: [{ text: send }, { variant: 'secondary', text: draft }, { variant: 'secondary', text: cancel }],
    short: [t('Day', 'يوم'), t('Week', 'أسبوع'), t('Month', 'شهر')].map((text) => ({ variant: 'secondary', text })),
    icons: [{ variant: 'secondary', label: t('Show as a list', 'عرض كقائمة'), icon: 'left-to-right-list-bullet' }, { variant: 'secondary', label: t('Show as cards', 'عرض كبطاقات'), icon: 'grid-view' }, { variant: 'secondary', label: t('Show on a map', 'عرض على خريطة'), icon: 'location-01' }],
  } satisfies Record<string, string | ButtonShape | readonly ButtonShape[]>;
}

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const part = parts(t), all = (shapes: readonly ButtonShape[], size?: string) => shapes.map((shape) => buttonMarkup({ ...shape, size })).join('');
    html(root, `<form data-look="form"><input class="hw-input" aria-label="${part.name}">${buttonMarkup(part.form)}</form>
      <div class="hw-inline" data-look="inline">${all(part.inline)}</div>
      <article class="hw-card" data-look="card"><div class="hw-card-body"><p>${part.body}</p></div><footer class="hw-card-footer">${buttonMarkup(part.card)}</footer></article>
      ${groups.map(([name, { narrowLayout, variant, orientation, size }, kind]) => `<div data-look="${name}"><div class="hw-button-group" role="group" aria-label="${part.group}"${variant ? ` data-variant="${variant}"` : ''}${orientation ? ` data-orientation="${orientation}"` : ''}${narrowLayout ? ` data-narrow-layout="${narrowLayout}"` : ''}>${all(part[kind], size)}</div></div>`).join('')}`);
    return () => root.replaceChildren();
  },
  react(root, { t }) {
    const part = parts(t), all = (shapes: readonly ButtonShape[]) => shapes.map((shape, key) => reactButton(shape, { key }));
    return mountReact(root, h('div', null, h('form', { 'data-look': 'form' }, h('input', { className: 'hw-input', 'aria-label': part.name }), reactButton(part.form)),
      h(Inline, { 'data-look': 'inline' } as never, all(part.inline)), h(Card, { 'data-look': 'card', footer: reactButton(part.card) } as never, h('p', null, part.body)),
      groups.map(([name, shape, kind]) => h('div', { key: name, 'data-look': name }, h(ButtonGroup, { ...shape, label: part.group } as never, all(part[kind]))))));
  },
  vue(root, { t }) {
    const part = parts(t), all = (shapes: readonly ButtonShape[]) => shapes.map((shape) => vueButton(shape));
    return mountVue(root, { render: () => vh('div', [vh('form', { 'data-look': 'form' }, [vh('input', { class: 'hw-input', 'aria-label': part.name }), vueButton(part.form)]),
      vh(VueInline, { 'data-look': 'inline' }, () => all(part.inline)), vh(VueCard, { 'data-look': 'card' }, { default: () => vh('p', part.body), footer: () => vueButton(part.card) }),
      ...groups.map(([name, shape, kind]) => vh('div', { 'data-look': name }, [vh(VueButtonGroup, { ...shape, label: part.group } as never, () => all(part[kind]))]))]) });
  },
  angular(root, { t }) {
    const part = parts(t), all = (shapes: readonly ButtonShape[]) => shapes.map((shape) => buttonTemplate(shape)).join('');
    @Component({
      selector: 'fixture-button-layout', standalone: true, imports: [HwButtonComponent, HwButtonGroupComponent, HwCardComponent, HwIconButtonComponent, HwInlineComponent],
      template: `<form data-look="form"><input class="hw-input" aria-label="${part.name}">${buttonTemplate(part.form)}</form>
        <hw-inline data-look="inline">${all(part.inline)}</hw-inline>
        <hw-card data-look="card"><p>${part.body}</p>${buttonTemplate(part.card, 'hwCardFooter')}</hw-card>
        ${groups.map(([name, shape, kind]) => `<div data-look="${name}"><hw-button-group label="${part.group}" ${Object.entries(shape).map(([key, value]) => `${key}="${value}"`).join(' ')}>${all(part[kind])}</hw-button-group></div>`).join('')}`,
    })
    class Fixture {}
    return mountAngular(root, Fixture);
  },
};
export default fixture;
