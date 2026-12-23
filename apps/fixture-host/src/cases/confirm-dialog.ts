// confirm-dialog: the four uses of a confirmation. A destructive question whose answer takes time, a message with one button, a
// question with a field, and with ?ask a question from code, whose dialog is empty until it is asked. The work of the first one
// ends with the event "finish" of the window. What the reader answered stands below the buttons.
import { Component, signal } from '@angular/core';
import { HwButtonDirective, HwConfirmDialogComponent, HwConfirmDialogContentDirective } from '@hawiyah/angular';
import { Button, ConfirmDialog, useConfirm } from '@hawiyah/react';
import { createConfirmDialog } from '@hawiyah/vanilla';
import * as vue from '@hawiyah/vue';
import { Fragment, useEffect, useState } from 'react';
import { h as vh, ref } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

const texts = ({ t }: FixtureContext) => ({
  remove: { open: t('Delete the file', 'حذف الملف'), title: t('Delete the file?', 'هل تريد حذف الملف؟'), description: t('It cannot be restored.', 'لا يمكن استعادته.'), confirmLabel: t('Delete', 'حذف'), cancelLabel: t('Keep it', 'الاحتفاظ به') },
  notice: { open: t('About the deadline', 'عن الموعد النهائي'), title: t('The deadline has changed', 'تغيّر الموعد النهائي'), description: t('Send the request before 1 May.', 'أرسل الطلب قبل 1 مايو.'), confirmLabel: t('Understood', 'فهمت') },
  reject: { open: t('Reject the request', 'رفض الطلب'), title: t('Reject the request?', 'هل تريد رفض الطلب؟'), description: t('The applicant reads your reason.', 'يقرأ مقدّم الطلب السبب.'), confirmLabel: t('Reject', 'رفض'), cancelLabel: t('Back', 'رجوع') },
  leave: { open: t('Leave the page', 'مغادرة الصفحة'), title: t('Leave the page?', 'هل تريد مغادرة الصفحة؟'), description: t('Your changes are not saved.', 'لم تُحفظ التغييرات.'), confirmLabel: t('Leave', 'مغادرة'), cancelLabel: t('Stay', 'البقاء') },
  working: t('Deleting the file', 'جارٍ حذف الملف'), reason: t('Reason', 'السبب'),
});
type Texts = ReturnType<typeof texts>;
const tones = { remove: 'danger', notice: 'info', reject: 'warning', leave: 'neutral' } as const;
const icons = { danger: 'cancel-circle', info: 'information-circle', warning: 'alert-02', neutral: 'minus-sign-circle' };
const answerOf = (data: FormData) => `rejected:${String(data.get('reason'))}`;
/** Runs `done` when the test lets the work end. */
function onFinish(done: () => void): () => void { window.addEventListener('finish', done); return () => window.removeEventListener('finish', done); }

const fixture: FixtureCase = {
  vanilla(root, context) {
    const text = texts(context), kinds = (['remove', 'notice', 'reject', 'leave'] as const).slice(0, context.params.has('ask') ? 4 : 3);
    const button = (label: string, variant: string, attributes = '', type = 'button') => `<button class="hw-button" type="${type}" data-variant="${variant}" data-size="md" ${attributes}>${label}</button>`;
    const dialogOf = (kind: (typeof kinds)[number]) => {
      const { title, description, confirmLabel, cancelLabel } = { cancelLabel: '', ...text[kind] }, id = `vanilla-${kind}`, tone = tones[kind], field = kind === 'reject';
      const parts = `<div class="hw-dialog-body"><p id="${id}-description">${description}</p>${field ? `<label class="hw-field"><span class="hw-label">${text.reason}</span><input class="hw-input" name="reason" required></label>` : ''}</div>
        <footer class="hw-dialog-footer">${cancelLabel ? button(cancelLabel, 'secondary', 'data-hw-dialog-close') : ''}${button(confirmLabel, tone === 'danger' ? 'danger' : 'primary', 'data-hw-dialog-confirm', field ? 'submit' : 'button')}</footer>`;
      return `<dialog class="hw-dialog hw-confirm-dialog" id="${id}" role="alertdialog" data-variant="notification" data-tone="${tone}" aria-labelledby="${id}-title" aria-describedby="${id}-description">
        <header class="hw-dialog-header"><span class="hw-icon-background hw-dialog-icon" data-variant="featured" data-size="lg" data-tone="${tone}" aria-hidden="true"><span class="hw-icon" data-icon="${icons[tone]}"></span></span><h2 id="${id}-title">${title}</h2></header>
        ${field ? `<form>${parts}</form>` : parts}
      </dialog>`;
    };
    html(root, `<div class="hw-stack">${kinds.map(kind => button(text[kind].open, 'secondary', `aria-haspopup="dialog" ${kind === 'leave' ? 'data-ask' : `data-hw-dialog-open="vanilla-${kind}"`}`) + dialogOf(kind)).join('')}<output></output></div>`);
    const output = root.querySelector('output')!, note = (word: string) => { output.textContent = `${output.textContent} ${word}`.trim(); }, dialog = (kind: string) => root.querySelector<HTMLDialogElement>(`#vanilla-${kind}`)!;
    const remove = createConfirmDialog(dialog('remove'), { loadingMessage: text.working, onConfirm: () => { note('confirmed'); remove.setLoading(true); } });
    const notice = createConfirmDialog(dialog('notice'), { onConfirm: () => { note('noted'); notice.close(); } });
    const reject = createConfirmDialog(dialog('reject'), { onConfirm: data => { note(answerOf(data)); reject.close(); } });
    const leave = context.params.has('ask') ? createConfirmDialog(dialog('leave')) : undefined;
    root.querySelector('[data-ask]')?.addEventListener('click', () => { void leave!.confirm().then(answer => note(answer ? 'left' : 'stayed')); });
    const end = onFinish(() => { remove.close(); note('deleted'); });
    return () => { end(); for (const controller of [remove, notice, reject, leave]) controller?.destroy(); };
  },
  react(root, context) {
    const text = texts(context);
    function App() {
      const [log, setLog] = useState(''), note = (word: string) => setLog(before => `${before} ${word}`.trim());
      const [open, setOpen] = useState<keyof Texts | undefined>(), [loading, setLoading] = useState(false), { confirm, dialogProps } = useConfirm();
      useEffect(() => onFinish(() => { setLoading(false); setOpen(undefined); note('deleted'); }), []);
      const question = (kind: 'remove' | 'notice' | 'reject', onConfirm: (data: FormData) => void) => { const { open: label, ...own } = text[kind]; return { ...own, tone: tones[kind], open: open === kind, onOpenChange: (next: boolean) => setOpen(next ? kind : undefined), trigger: h(Button, { variant: 'secondary' }, label), onConfirm }; };
      const { open: leaveLabel, ...leave } = text.leave;
      return h('div', { className: 'hw-stack' },
        h(ConfirmDialog, { ...question('remove', () => { note('confirmed'); setLoading(true); }), loading, loadingMessage: text.working }),
        h(ConfirmDialog, question('notice', () => { note('noted'); setOpen(undefined); })),
        h(ConfirmDialog, question('reject', data => { note(answerOf(data)); setOpen(undefined); }), h('label', { className: 'hw-field' }, h('span', { className: 'hw-label' }, text.reason), h('input', { className: 'hw-input', name: 'reason', required: true }))),
        context.params.has('ask') && h(Fragment, null, h(Button, { variant: 'secondary', 'aria-haspopup': 'dialog', onClick: () => { void confirm({ ...leave, tone: tones.leave }).then(answer => note(answer ? 'left' : 'stayed')); } }, leaveLabel), h(ConfirmDialog, dialogProps)),
        h('output', null, log));
    }
    return mountReact(root, h(App));
  },
  vue(root, context) {
    const text = texts(context), secondary = { variant: 'secondary' } as const;
    return mountVue(root, {
      setup() {
        const log = ref(''), note = (word: string) => { log.value = `${log.value} ${word}`.trim(); }, open = ref<keyof Texts>(), loading = ref(false), { confirm, dialogProps } = vue.useConfirm();
        onFinish(() => { loading.value = false; open.value = undefined; note('deleted'); });
        const question = (kind: 'remove' | 'notice' | 'reject', onConfirm: (data: FormData) => void) => { const { open: _, ...own } = text[kind]; return { ...own, tone: tones[kind], open: open.value === kind, 'onUpdate:open': (next: boolean) => { open.value = next ? kind : undefined; }, onConfirm }; };
        const trigger = (kind: 'remove' | 'notice' | 'reject') => ({ trigger: ({ attrs }: { attrs: Record<string, unknown> }) => vh(vue.Button, { ...secondary, ...attrs }, () => text[kind].open) });
        const { open: leaveLabel, ...leave } = text.leave;
        return () => vh('div', { class: 'hw-stack' }, [
          vh(vue.ConfirmDialog, { ...question('remove', () => { note('confirmed'); loading.value = true; }), loading: loading.value, loadingMessage: text.working }, trigger('remove')),
          vh(vue.ConfirmDialog, question('notice', () => { note('noted'); open.value = undefined; }), trigger('notice')),
          vh(vue.ConfirmDialog, question('reject', data => { note(answerOf(data)); open.value = undefined; }), { ...trigger('reject'), default: () => vh('label', { class: 'hw-field' }, [vh('span', { class: 'hw-label' }, text.reason), vh('input', { class: 'hw-input', name: 'reason', required: true })]) }),
          ...context.params.has('ask') ? [vh(vue.Button, { ...secondary, 'aria-haspopup': 'dialog', onClick: () => { void confirm({ ...leave, tone: tones.leave }).then(answer => note(answer ? 'left' : 'stayed')); } }, () => leaveLabel), vh(vue.ConfirmDialog, dialogProps.value)] : [],
          vh('output', log.value),
        ]);
      },
    });
  },
  angular(root, context) {
    @Component({
      selector: 'fixture-confirm-dialog',
      standalone: true,
      imports: [HwButtonDirective, HwConfirmDialogComponent, HwConfirmDialogContentDirective],
      template: `<div class="hw-stack">
        <button hwButton type="button" variant="secondary" aria-haspopup="dialog" (click)="open.set('remove')">{{ text.remove.open }}</button>
        <hw-confirm-dialog tone="danger" [title]="text.remove.title" [description]="text.remove.description" [confirmLabel]="text.remove.confirmLabel" [cancelLabel]="text.remove.cancelLabel" [loading]="loading()" [loadingMessage]="text.working" [open]="open() === 'remove'" (openChange)="turn('remove', $event)" (confirmed)="note('confirmed'); loading.set(true)" />
        <button hwButton type="button" variant="secondary" aria-haspopup="dialog" (click)="open.set('notice')">{{ text.notice.open }}</button>
        <hw-confirm-dialog tone="info" [title]="text.notice.title" [description]="text.notice.description" [confirmLabel]="text.notice.confirmLabel" [open]="open() === 'notice'" (openChange)="turn('notice', $event)" (confirmed)="note('noted'); open.set(undefined)" />
        <button hwButton type="button" variant="secondary" aria-haspopup="dialog" (click)="open.set('reject')">{{ text.reject.open }}</button>
        <hw-confirm-dialog tone="warning" [title]="text.reject.title" [description]="text.reject.description" [confirmLabel]="text.reject.confirmLabel" [cancelLabel]="text.reject.cancelLabel" [open]="open() === 'reject'" (openChange)="turn('reject', $event)" (confirmed)="note(answerOf($event)); open.set(undefined)">
          <ng-template hwConfirmDialogContent><label class="hw-field"><span class="hw-label">{{ text.reason }}</span><input class="hw-input" name="reason" required></label></ng-template>
        </hw-confirm-dialog>
        @if (asks) {<button hwButton type="button" variant="secondary" aria-haspopup="dialog" (click)="ask(question)">{{ text.leave.open }}</button><hw-confirm-dialog #question />}
        <output>{{ log() }}</output>
      </div>`,
    })
    class FixtureConfirmDialog {
      readonly text = texts(context);
      readonly answerOf = answerOf;
      readonly asks = context.params.has('ask');
      readonly log = signal('');
      readonly open = signal<keyof Texts | undefined>(undefined);
      readonly loading = signal(false);
      constructor() { onFinish(() => { this.loading.set(false); this.open.set(undefined); this.note('deleted'); }); }
      note(word: string) { this.log.update(before => `${before} ${word}`.trim()); }
      turn(kind: keyof Texts, open: boolean) { this.open.set(open ? kind : undefined); }
      ask(question: HwConfirmDialogComponent) { const { open: _, ...own } = this.text.leave; void question.confirm({ ...own, tone: tones.leave }).then(answer => this.note(answer ? 'left' : 'stayed')); }
    }
    return mountAngular(root, FixtureConfirmDialog);
  },
};

export default fixture;
