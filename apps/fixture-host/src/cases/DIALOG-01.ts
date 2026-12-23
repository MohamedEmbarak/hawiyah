// DIALOG-01: closing a dialog returns focus to the button that opened it, and
// leaves focus where the reader has put it since. The browser reports the
// closing in a later task, so a reader on a slow device can already be in the
// field beside the button when the close event arrives.
import { Component } from '@angular/core';
import { HwDialogComponent } from '@hawiyah/angular';
import { Dialog as ReactDialog } from '@hawiyah/react';
import { enhance } from '@hawiyah/vanilla';
import { Dialog as VueDialog } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

const texts = (t: FixtureContext['t']) => ({
  open: t('Review request', 'مراجعة الطلب'),
  title: t('Request details', 'تفاصيل الطلب'),
  body: t('The request is ready to send.', 'الطلب جاهز للإرسال.'),
  close: t('Close', 'إغلاق'),
  field: t('Reference', 'المرجع'),
});

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const text = texts(t);
    html(root, `
      <button class="hw-button" type="button" data-variant="primary" data-size="md" data-hw-dialog-open="fixture-dialog">${text.open}</button>
      <dialog class="hw-dialog" id="fixture-dialog" data-hw="dialog" aria-labelledby="fixture-dialog-title">
        <header class="hw-dialog-header"><h2 id="fixture-dialog-title">${text.title}</h2><button class="hw-button" type="button" data-variant="ghost" data-size="md" aria-label="${text.close}" data-hw-dialog-close><span class="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true"></span></button></header>
        <div class="hw-dialog-body"><p>${text.body}</p></div>
      </dialog>
      <input class="hw-input" aria-label="${text.field}">`);
    return enhance(root);
  },
  react(root, { t }) {
    const text = texts(t);
    return mountReact(root, h('div', null,
      h(ReactDialog, { title: text.title, closeLabel: text.close, trigger: h('button', { type: 'button' as const, className: 'hw-button' }, text.open) }, h('p', null, text.body)),
      h('input', { className: 'hw-input', 'aria-label': text.field })));
  },
  vue(root, { t }) {
    const text = texts(t);
    return mountVue(root, {
      render: () => vh('div', [
        vh(VueDialog, { title: text.title, closeLabel: text.close }, {
          trigger: ({ attrs }: { attrs: Record<string, unknown> }) => vh('button', { type: 'button', class: 'hw-button', ...attrs }, text.open),
          default: () => vh('p', text.body),
        }),
        vh('input', { class: 'hw-input', 'aria-label': text.field }),
      ]),
    });
  },
  angular(root, { t }) {
    const text = texts(t);
    @Component({
      selector: 'fixture-dialog',
      standalone: true,
      imports: [HwDialogComponent],
      template: `<button #trigger type="button" class="hw-button" (click)="dialog.show(trigger)">{{ text.open }}</button><hw-dialog #dialog [title]="text.title" [closeLabel]="text.close"><p>{{ text.body }}</p></hw-dialog><input class="hw-input" [attr.aria-label]="text.field">`,
    })
    class FixtureDialog {
      text = text;
    }
    return mountAngular(root, FixtureDialog);
  },
};

export default fixture;
