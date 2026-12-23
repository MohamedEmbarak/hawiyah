// toast-queue: a page that adds its messages to one queue. Three are shown and the others wait. The buttons are those of the
// page: a new message, an upload whose ring becomes its result, an error that comes again and again, and a text that looks
// like markup. The page starts with a message that is loading, one with a link, one that fails and one that waits. The key F8
// leads to the messages, and the name of the region says so.
import { Component } from '@angular/core';
import { createToastQueue as createAngularQueue, HwToastRegionComponent, toastMessages } from '@hawiyah/angular';
import { createToastQueue, type ToastQueue } from '@hawiyah/core';
import { createToastQueue as createReactQueue, ToastRegion, useToastQueue } from '@hawiyah/react';
import { createToastRegion } from '@hawiyah/vanilla';
import { createToastQueue as createVueQueue, ToastRegion as VueToastRegion, useToastQueue as useVueToastQueue } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

const texts = (t: FixtureContext['t']) => ({ label: t('Notifications, F8', 'الإشعارات، F8'), shortcut: 'F8', getDismissLabel: t('Dismiss: {title}', 'إغلاق الإشعار: {title}'), getToneLabel: (tone: string) => tone === 'danger' ? t('Error:', 'خطأ:') : '' });

/** The buttons of the page and the first messages. Returns the element for the region. */
function page(root: HTMLElement, t: FixtureContext['t'], queue: ToastQueue): HTMLElement {
  const buttons = { add: t('Save the draft', 'حفظ المسودة'), upload: t('Upload the file', 'رفع الملف'), finish: t('Finish the upload', 'إكمال الرفع'), stop: t('Break the connection', 'قطع الاتصال'), offline: t('Try the payment', 'محاولة السداد'), markup: t('Show the note', 'عرض الملاحظة') };
  html(root, `<div class="hw-inline">${Object.entries(buttons).map(([name, label]) => `<button type="button" class="hw-button" data-variant="secondary" data-do="${name}">${label}</button>`).join('')}</div><div></div>`);
  let drafts = 0; let settle: { resolve(value: string): void; reject(reason: unknown): void } | undefined;
  const actions: Record<string, () => unknown> = {
    add: () => queue.add({ id: `draft-${drafts += 1}`, title: t('Draft saved', 'حُفظت المسودة'), message: t(`Version ${drafts}`, `النسخة ${drafts}`), tone: 'success' }),
    upload: () => queue.run(new Promise<string>((resolve, reject) => { settle = { resolve, reject }; }), {
      pending: { id: 'upload', title: t('Uploading the file', 'جارٍ رفع الملف'), message: t('You can go on with your request.', 'يمكنك متابعة طلبك.') },
      success: (name) => ({ title: t('File uploaded', 'رُفع الملف'), message: name, tone: 'success' }),
      error: () => ({ title: t('File not uploaded', 'تعذر رفع الملف'), message: t('Check your connection and try again.', 'تحقق من اتصالك وحاول مرة أخرى.'), tone: 'danger', urgent: true }),
    }).catch(() => undefined),
    finish: () => settle?.resolve('passport.pdf'),
    stop: () => settle?.reject(new Error('offline')),
    offline: () => queue.add({ id: 'offline', title: t('Payment failed', 'تعذر السداد'), message: t('No amount was taken. Try again.', 'لم يُخصم أي مبلغ. حاول مرة أخرى.'), tone: 'danger', urgent: true }),
    markup: () => queue.add({ id: 'markup', title: '<b>Note</b>', message: '<img src="x" onerror="document.title = \'broken\'">' }),
  };
  root.addEventListener('click', (event) => { actions[(event.target as Element).closest<HTMLElement>('[data-do]')?.dataset.do ?? '']?.(); });
  queue.add({ id: 'report', title: t('Report in preparation', 'جارٍ إعداد التقرير'), message: t('This takes about a minute.', 'يستغرق ذلك نحو دقيقة.'), loading: true });
  queue.add({ id: 'sent', title: t('Request sent', 'أُرسل الطلب'), message: t('The answer comes within three working days.', 'يصلك الرد خلال ثلاثة أيام عمل.'), tone: 'success', action: { label: t('View request', 'عرض الطلب'), href: '#requests' } });
  actions.offline!();
  queue.add({ id: 'hours', message: t('The office is closed on Sunday.', 'المكتب مغلق يوم الأحد.'), tone: 'neutral' });
  queue.add({ id: 'waits', message: t('A new version of the form is ready.', 'تتوفر نسخة جديدة من النموذج.') });
  return root.lastElementChild as HTMLElement;
}

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const queue = createToastQueue(), host = page(root, t, queue);
    html(host, '<section class="hw-toast-region" data-variant="inline"></section>');
    const controller = createToastRegion(host.querySelector('section')!, { ...texts(t), queue });
    return () => controller.destroy();
  },
  react(root, { t }) {
    const queue = createReactQueue(), host = page(root, t, queue);
    const Messages = () => h(ToastRegion, { ...texts(t), variant: 'inline', messages: useToastQueue(queue), onDismiss: queue.dismiss });
    return mountReact(host, h(Messages));
  },
  vue(root, { t }) {
    const queue = createVueQueue(), host = page(root, t, queue);
    return mountVue(host, { setup() { const messages = useVueToastQueue(queue); return () => vh(VueToastRegion, { ...texts(t), variant: 'inline', messages: messages.value, onDismiss: queue.dismiss }); } });
  },
  angular(root, { t }) {
    const queue = createAngularQueue(), host = page(root, t, queue);
    @Component({
      selector: 'fixture-toast-queue',
      standalone: true,
      imports: [HwToastRegionComponent],
      template: '<hw-toast-region variant="inline" [label]="text.label" [getDismissLabel]="text.getDismissLabel" [getToneLabel]="text.getToneLabel" [shortcut]="text.shortcut" [messages]="messages()" (dismissed)="queue.dismiss($event)" />',
    })
    class FixtureToastQueue {
      text = texts(t);
      queue = queue;
      messages = toastMessages(queue);
    }
    return mountAngular(host, FixtureToastQueue);
  },
};

export default fixture;
