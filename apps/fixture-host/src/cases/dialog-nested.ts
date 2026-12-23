// dialog-nested: a form in a dialog that asks before what was typed is thrown away. The question stands inside the dialog, and
// its answer closes the form alone: the application says nothing about the question. A second button opens both in one change.
// What the application heard of the question stands below the buttons.
import { Component, signal } from '@angular/core';
import { HwButtonDirective, HwConfirmDialogComponent, HwDialogComponent } from '@hawiyah/angular';
import { Button, ConfirmDialog, Dialog, type CloseRequest } from '@hawiyah/react';
import { createConfirmDialog, createDialog } from '@hawiyah/vanilla';
import * as vue from '@hawiyah/vue';
import { useState } from 'react';
import { h as vh, ref } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

const texts = ({ t }: FixtureContext) => ({
  edit: t('Edit the address', 'تعديل العنوان'), both: t('Go on where you stopped', 'المتابعة من حيث توقفت'), title: t('Address', 'العنوان'), close: t('Close', 'إغلاق'), street: t('Street', 'الشارع'),
  question: { title: t('Discard the changes?', 'هل تريد تجاهل التغييرات؟'), description: t('They are not saved.', 'لم تُحفظ بعد.'), confirmLabel: t('Discard', 'تجاهل'), cancelLabel: t('Go on editing', 'متابعة التعديل') },
});

const fixture: FixtureCase = {
  vanilla(root, context) {
    const text = texts(context), button = (label: string, variant: string, attributes: string) => `<button class="hw-button" type="button" data-variant="${variant}" data-size="md" ${attributes}>${label}</button>`;
    html(root, `<div class="hw-stack">${button(text.edit, 'primary', 'aria-haspopup="dialog" data-hw-dialog-open="vanilla-form"')}${button(text.both, 'secondary', 'aria-haspopup="dialog" data-both')}
      <dialog class="hw-dialog" id="vanilla-form" aria-labelledby="vanilla-form-title">
        <header class="hw-dialog-header"><h2 id="vanilla-form-title">${text.title}</h2><button class="hw-button" type="button" data-variant="ghost" data-size="md" aria-label="${text.close}" data-hw-dialog-close><span class="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true"></span></button></header>
        <div class="hw-dialog-body"><label class="hw-field"><span class="hw-label">${text.street}</span><input class="hw-input" autofocus></label>
          <dialog class="hw-dialog hw-confirm-dialog" id="vanilla-question" role="alertdialog" data-variant="notification" data-tone="warning" aria-labelledby="vanilla-question-title" aria-describedby="vanilla-question-description">
            <header class="hw-dialog-header"><span class="hw-icon-background hw-dialog-icon" data-variant="featured" data-size="lg" data-tone="warning" aria-hidden="true"><span class="hw-icon" data-icon="alert-02"></span></span><h2 id="vanilla-question-title">${text.question.title}</h2></header>
            <div class="hw-dialog-body"><p id="vanilla-question-description">${text.question.description}</p></div>
            <footer class="hw-dialog-footer">${button(text.question.cancelLabel, 'secondary', 'data-hw-dialog-close')}${button(text.question.confirmLabel, 'primary', 'data-hw-dialog-confirm')}</footer>
          </dialog>
        </div>
      </dialog><output></output></div>`);
    const output = root.querySelector('output')!, both = root.querySelector<HTMLElement>('[data-both]')!;
    const question = createConfirmDialog(root.querySelector<HTMLDialogElement>('#vanilla-question')!, { onConfirm: () => form.close(), onOpenChange: open => { if (!open) output.textContent = `${output.textContent} closed`.trim(); } });
    const form = createDialog(root.querySelector<HTMLDialogElement>('#vanilla-form')!, { onCloseRequest: request => { request.preventDefault(); question.show(); } });
    both.addEventListener('click', () => { question.show(); form.show(both); });
    return () => { question.destroy(); form.destroy(); };
  },
  react(root, context) {
    const text = texts(context);
    function App() {
      const [log, setLog] = useState(''), [editing, setEditing] = useState(false), [asking, setAsking] = useState(false);
      return h('div', { className: 'hw-stack' },
        h(Dialog, {
          title: text.title, closeLabel: text.close, open: editing, onOpenChange: setEditing, trigger: h(Button, null, text.edit),
          onCloseRequest: (request: CloseRequest) => { request.preventDefault(); setAsking(true); },
        }, h('label', { className: 'hw-field' }, h('span', { className: 'hw-label' }, text.street), h('input', { className: 'hw-input', autoFocus: true })),
        h(ConfirmDialog, { ...text.question, tone: 'warning', open: asking, onOpenChange: open => { setAsking(open); if (!open) setLog(before => `${before} closed`.trim()); }, onConfirm: () => setEditing(false) })),
        h(Button, { variant: 'secondary', 'aria-haspopup': 'dialog', onClick: () => { setAsking(true); setEditing(true); } }, text.both), h('output', null, log));
    }
    return mountReact(root, h(App));
  },
  vue(root, context) {
    const text = texts(context), log = ref(''), editing = ref(false), asking = ref(false);
    return mountVue(root, { render: () => vh('div', { class: 'hw-stack' }, [
      vh(vue.Dialog, {
        title: text.title, closeLabel: text.close, open: editing.value, 'onUpdate:open': (open: boolean) => { editing.value = open; },
        onCloseRequest: (request: vue.CloseRequest) => { request.preventDefault(); asking.value = true; },
      }, {
        trigger: ({ attrs }: { attrs: Record<string, unknown> }) => vh(vue.Button, attrs, () => text.edit),
        default: () => [vh('label', { class: 'hw-field' }, [vh('span', { class: 'hw-label' }, text.street), vh('input', { class: 'hw-input', autofocus: true })]),
          vh(vue.ConfirmDialog, { ...text.question, tone: 'warning', open: asking.value, 'onUpdate:open': (open: boolean) => { asking.value = open; if (!open) log.value = `${log.value} closed`.trim(); }, onConfirm: () => { editing.value = false; } })],
      }),
      vh(vue.Button, { variant: 'secondary', 'aria-haspopup': 'dialog', onClick: () => { asking.value = editing.value = true; } }, () => text.both), vh('output', log.value),
    ]) });
  },
  angular(root, context) {
    @Component({
      selector: 'fixture-dialog-nested',
      standalone: true,
      imports: [HwButtonDirective, HwConfirmDialogComponent, HwDialogComponent],
      template: `<div class="hw-stack">
        <button hwButton type="button" aria-haspopup="dialog" (click)="editing.set(true)">{{ text.edit }}</button>
        <hw-dialog [title]="text.title" [closeLabel]="text.close" [(open)]="editing" (closeRequest)="$event.preventDefault(); asking.set(true)">
          <label class="hw-field"><span class="hw-label">{{ text.street }}</span><input class="hw-input" autofocus></label>
          <hw-confirm-dialog tone="warning" [title]="text.question.title" [description]="text.question.description" [confirmLabel]="text.question.confirmLabel" [cancelLabel]="text.question.cancelLabel" [open]="asking()" (openChange)="turn($event)" (confirmed)="editing.set(false)" />
        </hw-dialog>
        <button hwButton type="button" variant="secondary" aria-haspopup="dialog" (click)="asking.set(true); editing.set(true)">{{ text.both }}</button><output>{{ log() }}</output>
      </div>`,
    })
    class FixtureDialogNested {
      readonly text = texts(context);
      readonly log = signal('');
      readonly editing = signal(false);
      readonly asking = signal(false);
      turn(open: boolean) { this.asking.set(open); if (!open) this.log.update(before => `${before} closed`.trim()); }
    }
    return mountAngular(root, FixtureDialogNested);
  },
};

export default fixture;
