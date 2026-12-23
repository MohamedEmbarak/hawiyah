// INITIAL-FOCUS-01 (browser half): the control marked in the content of a dialog takes the
// first focus on every opening, although the close button and another field come before it.
// The mark is autoFocus in React and the native autofocus attribute in the other adapters.
import { Component } from '@angular/core';
import { HwButtonComponent, HwDialogComponent } from '@hawiyah/angular';
import { Button, Dialog, type ButtonActionProps } from '@hawiyah/react';
import { enhance } from '@hawiyah/vanilla';
import { Button as VueButton, Dialog as VueDialog } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

const texts = (t: FixtureContext['t']) => ({
  open: t('Edit details', 'تعديل البيانات'),
  title: t('Contact details', 'بيانات التواصل'),
  close: t('Close', 'إغلاق'),
  name: t('Name', 'الاسم'),
  phone: t('Mobile number', 'رقم الجوال'),
});

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const text = texts(t);
    html(
      root,
      `<button class="hw-button" type="button" data-hw-dialog-open="vanilla-details">${text.open}</button><dialog class="hw-dialog" id="vanilla-details" data-hw="dialog" aria-labelledby="vanilla-details-title"><header class="hw-dialog-header"><h2 id="vanilla-details-title">${text.title}</h2><button class="hw-button" type="button" data-variant="ghost" data-hw-dialog-close aria-label="${text.close}"></button></header><div class="hw-dialog-body"><label class="hw-field"><span class="hw-label">${text.name}</span><input class="hw-input" name="name"></label><label class="hw-field"><span class="hw-label">${text.phone}</span><input class="hw-input" name="phone" autofocus></label></div></dialog>`,
    );
    return enhance(root);
  },
  react(root, { t }) {
    const text = texts(t);
    const field = (name: string, label: string, autoFocus = false) => h('label', { className: 'hw-field' }, h('span', { className: 'hw-label' }, label), h('input', { className: 'hw-input', name, autoFocus }));
    return mountReact(root, h(Dialog, { title: text.title, closeLabel: text.close, trigger: h<ButtonActionProps>(Button, null, text.open) }, field('name', text.name), field('phone', text.phone, true)));
  },
  vue(root, { t }) {
    const text = texts(t);
    const field = (name: string, label: string, attributes: Record<string, unknown> = {}) => vh('label', { class: 'hw-field' }, [vh('span', { class: 'hw-label' }, label), vh('input', { class: 'hw-input', name, ...attributes })]);
    return mountVue(root, {
      render: () => vh(VueDialog, { title: text.title, closeLabel: text.close }, {
        trigger: ({ attrs }: { attrs: Record<string, unknown> }) => vh(VueButton, attrs, () => text.open),
        default: () => [field('name', text.name), field('phone', text.phone, { autofocus: true })],
      }),
    });
  },
  angular(root, { t }) {
    @Component({
      selector: 'fixture-initial-focus',
      standalone: true,
      imports: [HwButtonComponent, HwDialogComponent],
      template: `<button hwButton type="button" (click)="open = true">{{ text.open }}</button><hw-dialog [title]="text.title" [closeLabel]="text.close" [(open)]="open"><label class="hw-field"><span class="hw-label">{{ text.name }}</span><input class="hw-input" name="name"></label><label class="hw-field"><span class="hw-label">{{ text.phone }}</span><input class="hw-input" name="phone" autofocus></label></hw-dialog>`,
    })
    class FixtureInitialFocus {
      text = texts(t);
      open = false;
    }
    return mountAngular(root, FixtureInitialFocus);
  },
};

export default fixture;
