// toast-while-modal: the messages of a page while its dialog is open. "Save and stay" in the dialog adds two messages to the
// queue of the page, one of them urgent, and changes the one that is visible. Nobody would hear them behind the dialog, so
// they come after it has closed. "Copy the link" adds one to the region inside the dialog, which is in the flow at the top
// of its body and shows it at once. "Delete the draft" opens a second dialog that the page opens with its own code.
import { Component } from '@angular/core';
import { HwButtonDirective, HwDialogComponent, HwToastRegionComponent, toastMessages } from '@hawiyah/angular';
import { createToastQueue, type ToastQueue } from '@hawiyah/core';
import { Button, Dialog, ToastRegion, useToastQueue } from '@hawiyah/react';
import { createDialog, createToastRegion } from '@hawiyah/vanilla';
import { Button as VueButton, Dialog as VueDialog, ToastRegion as VueToastRegion, useToastQueue as useVueToastQueue } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

const texts = (t: FixtureContext['t']) => ({
  open: t('Edit the request', 'تعديل الطلب'), title: t('Request 1042', 'الطلب 1042'), close: t('Close', 'إغلاق'),
  save: t('Save and stay', 'حفظ ومتابعة'), copy: t('Copy the link', 'نسخ الرابط'), remove: t('Delete the draft', 'حذف المسودة'), ask: t('Delete the draft?', 'هل تريد حذف المسودة؟'), confirm: t('Delete', 'حذف'),
  region: { label: t('Notifications', 'الإشعارات'), shortcut: 'F8', getDismissLabel: t('Dismiss: {title}', 'إغلاق الإشعار: {title}') },
  inside: { label: t('Messages of this dialog', 'رسائل هذه النافذة'), getDismissLabel: t('Dismiss: {title}', 'إغلاق الإشعار: {title}') },
});
type Texts = ReturnType<typeof texts>;

/** What the page does with its two queues. */
function page(root: HTMLElement, t: FixtureContext['t'], text: Texts): { queue: ToastQueue; inside: ToastQueue; press(name: 'save' | 'copy' | 'remove'): void } {
  const queue = createToastQueue({ limit: 5 }), inside = createToastQueue();
  queue.add({ id: 'draft', title: t('Draft', 'المسودة'), message: t('Saved an hour ago.', 'حُفظت قبل ساعة.') });
  html(root, `<dialog class="hw-dialog" aria-label="${text.ask}" data-ask><div class="hw-dialog-body"><button type="button" class="hw-button" data-tone="danger">${text.confirm}</button></div></dialog>`);
  const ask = root.querySelector<HTMLDialogElement>('[data-ask]')!;
  ask.querySelector('button')!.addEventListener('click', () => { queue.add({ id: 'removed', title: t('Draft deleted', 'حُذفت المسودة'), message: t('Request 1042 has no draft any more.', 'لم تعد للطلب 1042 مسودة.') }); ask.close(); });
  const actions = {
    save: () => { queue.add({ id: 'saved', title: t('Request saved', 'حُفظ الطلب'), message: t('You can go on later.', 'يمكنك المتابعة لاحقًا.'), tone: 'success' as const }); queue.add({ id: 'failed', title: t('Attachment missing', 'مرفق ناقص'), message: t('Add your passport.', 'أضف جواز سفرك.'), tone: 'danger' as const, urgent: true }); queue.update('draft', { message: t('Saved just now.', 'حُفظت الآن.') }); },
    copy: () => { inside.add({ id: 'copied', message: t('Link copied', 'نُسخ الرابط'), tone: 'success' as const }); },
    remove: () => ask.showModal(),
  };
  return { queue, inside, press: (name) => actions[name]() };
}
const NAMES = ['save', 'copy', 'remove'] as const;

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const text = texts(t), { queue, inside, press } = page(root, t, text);
    html(root, `<button type="button" class="hw-button" data-open>${text.open}</button><section class="hw-toast-region" data-variant="inline" data-page></section>
      <dialog class="hw-dialog" id="vanilla-request" aria-labelledby="vanilla-request-title"><header class="hw-dialog-header"><h2 id="vanilla-request-title">${text.title}</h2><button class="hw-button" type="button" data-variant="ghost" data-hw-dialog-close aria-label="${text.close}"></button></header><div class="hw-dialog-body"><section class="hw-toast-region" data-position="inline" data-inside></section>${NAMES.map((name) => `<button type="button" class="hw-button" data-variant="secondary" data-do="${name}">${text[name]}</button>`).join('')}</div></dialog>`);
    const opener = root.querySelector<HTMLElement>('[data-open]')!, find = (selector: string) => root.querySelector<HTMLElement>(selector)!;
    const dialog = createDialog(find('#vanilla-request') as HTMLDialogElement);
    opener.addEventListener('click', () => dialog.show(opener));
    for (const name of NAMES) find(`[data-do="${name}"]`).addEventListener('click', () => press(name));
    const regions = [createToastRegion(find('[data-page]'), { ...text.region, queue }), createToastRegion(find('[data-inside]'), { ...text.inside, queue: inside })];
    return () => { for (const controller of [...regions, dialog]) controller.destroy(); };
  },
  react(root, { t }) {
    const text = texts(t), { queue, inside, press } = page(root, t, text), host = root.appendChild(document.createElement('div'));
    const Messages = ({ from, ...props }: { from: ToastQueue } & Texts['region'] & Record<string, unknown>) => h(ToastRegion, { ...props, messages: useToastQueue(from), onDismiss: from.dismiss });
    return mountReact(host, h('div', null,
      h(Dialog, { title: text.title, closeLabel: text.close, trigger: h(Button, { 'data-open': '' } as object, text.open) },
        h(Messages, { ...text.inside, from: inside, position: 'inline', 'data-inside': '' }), NAMES.map((name) => h(Button, { key: name, variant: 'secondary', 'data-do': name, onClick: () => press(name) } as object, text[name]))),
      h(Messages, { ...text.region, from: queue, variant: 'inline', 'data-page': '' })));
  },
  vue(root, { t }) {
    const text = texts(t), { queue, inside, press } = page(root, t, text), host = root.appendChild(document.createElement('div'));
    return mountVue(host, {
      setup() {
        const messages = useVueToastQueue(queue), others = useVueToastQueue(inside);
        return () => [
          vh(VueDialog, { title: text.title, closeLabel: text.close }, {
            trigger: ({ attrs }: { attrs: Record<string, unknown> }) => vh(VueButton, { ...attrs, 'data-open': '' }, () => text.open),
            default: () => [vh(VueToastRegion, { ...text.inside, position: 'inline', messages: others.value, onDismiss: inside.dismiss, 'data-inside': '' }), ...NAMES.map((name) => vh(VueButton, { variant: 'secondary', 'data-do': name, onClick: () => press(name) }, () => text[name]))],
          }),
          vh(VueToastRegion, { ...text.region, variant: 'inline', messages: messages.value, onDismiss: queue.dismiss, 'data-page': '' }),
        ];
      },
    });
  },
  angular(root, { t }) {
    const text = texts(t), { queue, inside, press } = page(root, t, text), host = root.appendChild(document.createElement('div'));
    @Component({
      selector: 'fixture-toast-while-modal',
      standalone: true,
      imports: [HwButtonDirective, HwDialogComponent, HwToastRegionComponent],
      template: `<button hwButton type="button" data-open (click)="open = true">{{ text.open }}</button>
        <hw-dialog [title]="text.title" [closeLabel]="text.close" [(open)]="open">
          <hw-toast-region data-inside position="inline" [label]="text.inside.label" [getDismissLabel]="text.inside.getDismissLabel" [messages]="others()" (dismissed)="inside.dismiss($event)" />
          @for (name of names; track name) {<button hwButton type="button" variant="secondary" [attr.data-do]="name" (click)="press(name)">{{ text[name] }}</button>}
        </hw-dialog>
        <hw-toast-region data-page variant="inline" [shortcut]="text.region.shortcut" [label]="text.region.label" [getDismissLabel]="text.region.getDismissLabel" [messages]="messages()" (dismissed)="queue.dismiss($event)" />`,
    })
    class FixtureToastWhileModal {
      text = text; queue = queue; inside = inside; press = press; names = NAMES; open = false;
      messages = toastMessages(queue); others = toastMessages(inside);
    }
    return mountAngular(host, FixtureToastWhileModal);
  },
};

export default fixture;
