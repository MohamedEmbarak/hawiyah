// button-press: what Button and IconButton do. A form with one field whose button loads from its submission until the button
// beside it ends that; a form whose send button is unavailable but can be reached; a button that stays pressed; icon buttons
// with long names at both ends of the page and one for each side of the bubble; three joined icon buttons; a dialog with an
// icon button. What the application hears stands in data-log of the section.
import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { HwButtonComponent, HwButtonGroupComponent, HwDialogComponent, HwIconButtonComponent } from '@hawiyah/angular';
import { Button, ButtonGroup, Dialog, type ButtonActionProps } from '@hawiyah/react';
import { createButton, enhance } from '@hawiyah/vanilla';
import { Button as VueButton, ButtonGroup as VueButtonGroup, Dialog as VueDialog } from '@hawiyah/vue';
import { useState } from 'react';
import { h as vh, ref } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';
import { buttonMarkup, buttonTemplate, type ButtonShape } from '../shared/button-markup';
import { reactButton, vueButton } from '../shared/button-nodes';
import { markupRow, reactRow, vueRow } from '../shared/look';
import { recorder } from '../shared/requests';

function parts({ t, adapter }: FixtureContext) {
  const why = `${adapter}-why`;
  return {
    reference: t('Reference', 'المرجع'), why, reason: t('The request can be sent when every document is there.', 'يمكن إرسال الطلب عند اكتمال الوثائق.'),
    group: t('View', 'طريقة العرض'), open: t('Request details', 'تفاصيل الطلب'), close: t('Close', 'إغلاق'),
    send: { type: 'submit', text: t('Send the request', 'إرسال الطلب') }, sending: t('Sending your request', 'جارٍ إرسال طلبك'),
    stop: { variant: 'secondary', text: t('Stop', 'إيقاف') },
    later: { type: 'submit', disabled: true, focusableWhenDisabled: true, 'aria-describedby': why, text: t('Confirm', 'تأكيد') },
    follow: { variant: 'outline', text: t('Follow the request', 'متابعة الطلب') },
    ends: [{ label: t('Download the certified copy of the commercial registration certificate', 'تنزيل النسخة المصدقة من شهادة السجل التجاري'), icon: 'download-01' }, { label: t('Remove the commercial registration certificate from the request', 'إزالة شهادة السجل التجاري من الطلب'), icon: 'cancel-01' }],
    sides: (['top', 'bottom', 'start', 'end'] as const).map((tooltipPlacement) => ({ label: t('Search the requests', 'البحث في الطلبات'), icon: 'search-01', tooltipPlacement })),
    joined: [{ label: t('Show as a list', 'عرض كقائمة'), icon: 'left-to-right-list-bullet', variant: 'secondary' }, { label: t('Show as cards', 'عرض كبطاقات'), icon: 'grid-view', variant: 'secondary' }, { label: t('Show on a map', 'عرض على خريطة'), icon: 'location-01', variant: 'secondary' }],
    copy: { label: t('Copy the reference', 'نسخ المرجع'), icon: 'copy-01' },
  } satisfies Record<string, string | ButtonShape | readonly ButtonShape[]>;
}
// Room for a name at both sides of the row. A narrow page has none.
const room = 'max(0px, 50vw - 12rem)', wide = `padding-inline: ${room}`;

const fixture: FixtureCase = {
  vanilla(root, context) {
    const part = parts(context), log = recorder(root), id = 'fixture-button-dialog', all = (shapes: readonly ButtonShape[]) => shapes.map((shape) => buttonMarkup(shape)).join('');
    html(root, `${markupRow([
      ['form', `<form><input class="hw-input" name="reference" aria-label="${part.reference}">${buttonMarkup(part.send)}${buttonMarkup(part.stop)}</form>`],
      ['later', `<form>${buttonMarkup(part.later)}<p id="${part.why}">${part.reason}</p></form>`],
      ['follow', buttonMarkup({ ...part.follow, defaultPressed: false })],
      ['joined', `<div class="hw-button-group" role="group" aria-label="${part.group}" data-variant="attached">${all(part.joined)}</div>`],
      ['dialog', `<button class="hw-button" type="button" data-variant="secondary" data-size="md" data-hw-dialog-open="${id}">${part.open}</button><dialog class="hw-dialog" id="${id}" data-hw="dialog" aria-labelledby="${id}-title"><header class="hw-dialog-header"><h2 id="${id}-title">${part.open}</h2><button class="hw-button" type="button" data-variant="ghost" data-size="md" aria-label="${part.close}" data-hw-dialog-close><span class="hw-icon" data-icon="cancel-01" aria-hidden="true"></span></button></header><div class="hw-dialog-body">${buttonMarkup(part.copy)}</div></dialog>`],
    ])}<div class="fixture-ends" data-look="ends">${all(part.ends)}</div><div class="fixture-row" data-look="sides" style="${wide}">${all(part.sides)}</div>`);
    const at = (name: string) => [...root.querySelectorAll<HTMLElement>(`[data-look="${name}"] .hw-button:not([data-hw-dialog-open], [data-hw-dialog-close])`)], [send, stop] = at('form'), [form, later] = root.querySelectorAll('form');
    const sending = createButton(send!, { loadingMessage: part.sending, onLoadingChange: (loading) => log(['loading', loading]) });
    form!.addEventListener('submit', (event) => { event.preventDefault(); log('submit'); sending.setLoading(true); });
    send!.addEventListener('click', () => log('press')); stop!.addEventListener('click', () => sending.setLoading(false));
    later!.addEventListener('submit', (event) => { event.preventDefault(); log('later'); }); at('later')[0]!.addEventListener('click', () => log('later press'));
    const controllers = [sending, ...at('later').map((button) => createButton(button)), createButton(at('follow')[0]!, { onPressedChange: (pressed) => log(['pressed', pressed]) }), ...['joined', 'dialog', 'ends', 'sides'].flatMap(at).map((button) => createButton(button))], release = enhance(root);
    return () => { release(); for (const controller of controllers) controller.destroy(); root.replaceChildren(); };
  },
  react(root, context) {
    const part = parts(context), log = recorder(root), all = (shapes: readonly ButtonShape[]) => shapes.map((shape, key) => reactButton(shape, { key }));
    function Fixture() {
      const [loading, setLoading] = useState(false), change = (next: boolean) => { log(['loading', next]); setLoading(next); };
      return h('div', null, reactRow([
        ['form', h('form', { onSubmit: (event: React.FormEvent) => { event.preventDefault(); log('submit'); change(true); } }, h('input', { className: 'hw-input', name: 'reference', 'aria-label': part.reference }), reactButton(part.send, { loading, loadingMessage: part.sending, onClick: () => log('press') }), reactButton(part.stop, { onClick: () => change(false) }))],
        ['later', h('form', { onSubmit: (event: React.FormEvent) => { event.preventDefault(); log('later'); } }, reactButton(part.later, { onClick: () => log('later press') }), h('p', { id: part.why }, part.reason))],
        ['follow', reactButton(part.follow, { defaultPressed: false, onPressedChange: (pressed: boolean) => log(['pressed', pressed]) })],
        ['joined', h(ButtonGroup, { label: part.group, variant: 'attached' }, all(part.joined))],
        ['dialog', h(Dialog, { title: part.open, closeLabel: part.close, trigger: h<ButtonActionProps>(Button, { variant: 'secondary' }, part.open) }, reactButton(part.copy))],
      ]), h('div', { className: 'fixture-ends', 'data-look': 'ends' }, all(part.ends)), h('div', { className: 'fixture-row', 'data-look': 'sides', style: { paddingInline: room } }, all(part.sides)));
    }
    return mountReact(root, h(Fixture));
  },
  vue(root, context) {
    const part = parts(context), log = recorder(root), loading = ref(false), change = (next: boolean) => { log(['loading', next]); loading.value = next; };
    return mountVue(root, { render: () => vh('div', [vueRow([
      ['form', vh('form', { onSubmit: (event: Event) => { event.preventDefault(); log('submit'); change(true); } }, [vh('input', { class: 'hw-input', name: 'reference', 'aria-label': part.reference }), vueButton(part.send, { loading: loading.value, loadingMessage: part.sending, onClick: () => log('press') }), vueButton(part.stop, { onClick: () => change(false) })])],
      ['later', vh('form', { onSubmit: (event: Event) => { event.preventDefault(); log('later'); } }, [vueButton(part.later, { onClick: () => log('later press') }), vh('p', { id: part.why }, part.reason)])],
      ['follow', vueButton(part.follow, { defaultPressed: false, 'onUpdate:pressed': (pressed: boolean) => log(['pressed', pressed]) })],
      ['joined', vh(VueButtonGroup, { label: part.group, variant: 'attached' }, () => part.joined.map((shape) => vueButton(shape)))],
      ['dialog', vh(VueDialog, { title: part.open, closeLabel: part.close }, { trigger: ({ attrs }: { attrs: Record<string, unknown> }) => vh(VueButton, { variant: 'secondary', ...attrs }, () => part.open), default: () => vueButton(part.copy) })],
    ]), vh('div', { class: 'fixture-ends', 'data-look': 'ends' }, part.ends.map((shape) => vueButton(shape))), vh('div', { class: 'fixture-row', 'data-look': 'sides', style: wide }, part.sides.map((shape) => vueButton(shape)))]) });
  },
  angular(root, context) {
    const part = parts(context), log = recorder(root), all = (shapes: readonly ButtonShape[]) => shapes.map((shape) => buttonTemplate(shape)).join('');
    @Component({
      selector: 'fixture-button-press', standalone: true, imports: [HwButtonComponent, HwButtonGroupComponent, HwDialogComponent, HwIconButtonComponent],
      template: `${markupRow([
        ['form', `<form (submit)="$event.preventDefault(); log('submit'); change(true)"><input class="hw-input" name="reference" aria-label="${part.reference}">${buttonTemplate(part.send, `[loading]="loading" loadingMessage="${part.sending}" (click)="log('press')"`)}${buttonTemplate(part.stop, '(click)="change(false)"')}</form>`],
        ['later', `<form (submit)="$event.preventDefault(); log('later')">${buttonTemplate(part.later, `(click)="log('later press')"`)}<p id="${part.why}">${part.reason}</p></form>`],
        ['follow', buttonTemplate(part.follow, `[(pressed)]="follows" (pressedChange)="log(['pressed', $event])"`)],
        ['joined', `<hw-button-group label="${part.group}" variant="attached">${all(part.joined)}</hw-button-group>`],
        ['dialog', `<button hwButton #opener variant="secondary" (click)="dialog.show(opener.element)">${part.open}</button><hw-dialog #dialog title="${part.open}" closeLabel="${part.close}">${buttonTemplate(part.copy)}</hw-dialog>`],
      ])}<div class="fixture-ends" data-look="ends">${all(part.ends)}</div><div class="fixture-row" data-look="sides" style="${wide}">${all(part.sides)}</div>`,
    })
    class Fixture { loading = false; follows = false; log = log; private readonly changes = inject(ChangeDetectorRef); change(next: boolean) { log(['loading', next]); this.loading = next; this.changes.markForCheck(); } }
    return mountAngular(root, Fixture);
  },
};
export default fixture;
