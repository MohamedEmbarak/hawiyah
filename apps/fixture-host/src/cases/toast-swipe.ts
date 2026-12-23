// toast-swipe: a region of messages at a corner of the window, which `position` in the address names. The first two messages have
// a button, the third one stays. The ids of the messages that the reader dismissed stand in the page.
import { Component, signal } from '@angular/core';
import { HwToastRegionComponent, type HwToastMessage } from '@hawiyah/angular';
import { ToastRegion } from '@hawiyah/react';
import { createToastRegion } from '@hawiyah/vanilla';
import { ToastRegion as VueToastRegion } from '@hawiyah/vue';
import { useState } from 'react';
import { h as vh, ref } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

type Position = 'top-start' | 'top-end' | 'bottom-start' | 'bottom-end' | 'inline';
const setup = ({ t, params }: FixtureContext) => ({
  label: t('Notifications', 'الإشعارات'), dismiss: t('Dismiss', 'إغلاق'), position: (params.get('position') ?? 'bottom-end') as Position,
  messages: [
    { id: 'saved', message: t('The draft was saved.', 'حُفظت المسودة.'), tone: 'success' },
    { id: 'sent', message: t('The request was sent.', 'أُرسل الطلب.'), tone: 'info' },
    { id: 'session', message: t('Your session ends in five minutes.', 'تنتهي جلستك بعد خمس دقائق.'), tone: 'warning', dismissible: false },
  ] satisfies HwToastMessage[],
});

const fixture: FixtureCase = {
  vanilla(root, context) {
    const { label, dismiss, position, messages } = setup(context);
    html(root, `<section class="hw-toast-region" data-position="${position}">${messages.map(({ id, message, tone, dismissible = true }: HwToastMessage) => `<article class="hw-toast" data-hw-toast="${id}" data-tone="${tone}"${dismissible ? '' : ' data-hw-dismissible="false"'}><div class="hw-toast-content"><p>${message}</p></div><button class="hw-button hw-toast-dismiss" type="button" data-variant="ghost" data-size="md" data-hw-dismiss><span class="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true"></span></button></article>`).join('')}</section><output></output>`);
    const output = root.querySelector('output')!, region = createToastRegion(root.querySelector('section')!, { label, getDismissLabel: dismiss, onDismiss: id => { output.textContent = `${output.textContent} ${id}`.trim(); } });
    return () => region.destroy();
  },
  react(root, context) {
    const { label, dismiss, position, messages } = setup(context);
    function App() {
      const [gone, setGone] = useState<string[]>([]);
      return [h(ToastRegion, { key: 'region', label, position, getDismissLabel: dismiss, messages: messages.filter(({ id }) => !gone.includes(id)), onDismiss: (id: string) => setGone(before => [...before, id]) }), h('output', { key: 'output' }, gone.join(' '))];
    }
    return mountReact(root, h(App));
  },
  vue(root, context) {
    const { label, dismiss, position, messages } = setup(context), gone = ref<string[]>([]);
    return mountVue(root, { render: () => [vh(VueToastRegion, { label, position, getDismissLabel: dismiss, messages: messages.filter(({ id }) => !gone.value.includes(id)), onDismiss: (id: string) => { gone.value = [...gone.value, id]; } }), vh('output', gone.value.join(' '))] });
  },
  angular(root, context) {
    @Component({
      selector: 'fixture-toast-swipe', standalone: true, imports: [HwToastRegionComponent],
      template: `<hw-toast-region [label]="given.label" [position]="given.position" [getDismissLabel]="given.dismiss" [messages]="messages()" (dismissed)="dismiss($event)" /><output>{{ gone().join(' ') }}</output>`,
    })
    class FixtureToastSwipe {
      readonly given = setup(context);
      readonly messages = signal<readonly HwToastMessage[]>(this.given.messages);
      readonly gone = signal<string[]>([]);
      dismiss(id: string) { this.gone.update(before => [...before, id]); this.messages.update(before => before.filter(message => message.id !== id)); }
    }
    return mountAngular(root, FixtureToastSwipe);
  },
};

export default fixture;
