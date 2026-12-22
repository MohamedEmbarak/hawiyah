// confirmation-panel-form: a licence request whose form is replaced by the panel. The browser checks the required field
// and submits the form; the application prevents the navigation, reads the FormData, renders the panel in place of the
// form and calls its focus(). "Send another request" brings an empty form back, and the application focuses its field.
import { Component, Injector, ViewChild, afterNextRender, inject, signal } from '@angular/core';
import { HwButtonDirective, HwConfirmationPanelComponent, HwTextFieldComponent } from '@hawiyah/angular';
import { Button, ConfirmationPanel, TextField, type ConfirmationPanelHandle } from '@hawiyah/react';
import { enhance } from '@hawiyah/vanilla';
import { Button as VueButton, ConfirmationPanel as VueConfirmationPanel, TextField as VueTextField } from '@hawiyah/vue';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { h as vh, nextTick, ref } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

const texts = (t: FixtureContext['t']) => ({
  field: t('Business name', 'اسم المنشأة'),
  send: t('Send the request', 'إرسال الطلب'),
  panel: {
    title: t('Your licence request was sent', 'أُرسل طلب الرخصة'),
    description: t('We sent a copy of the request to your email address.', 'أرسلنا نسخة من الطلب إلى بريدك الإلكتروني.'),
    referenceLabel: t('Request number', 'رقم الطلب'),
    reference: 'HW-2026-004512',
    copyLabel: t('Copy the request number', 'نسخ رقم الطلب'),
    copiedMessage: t('Request number copied', 'نُسخ رقم الطلب'),
    failedMessage: t('The number was not copied. Select it and copy it yourself.', 'لم يُنسخ الرقم. حدّده ثم انسخه بنفسك.'),
  },
  again: t('Send another request', 'إرسال طلب آخر'),
});
/** What the browser submits. */
const businessOf = (form: EventTarget | null) => String(new FormData(form as HTMLFormElement).get('business'));

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const { field, send, panel, again } = texts(t);
    let cleanup = () => {};
    const show = (markup: string) => { cleanup(); root.replaceChildren(); html(root, markup); cleanup = enhance(root); };
    const ask = () => {
      show(`<form class="hw-stack"><div class="hw-field"><label class="hw-label" for="vanilla-business">${field}</label><input class="hw-input" id="vanilla-business" name="business" required></div>
        <button type="submit" class="hw-button" data-variant="primary" data-size="md">${send}</button></form>`);
      root.querySelector('form')!.addEventListener('submit', (event) => { event.preventDefault(); confirm(businessOf(event.currentTarget)); });
    };
    const confirm = (business: string) => {
      show(`<section class="hw-confirmation" data-tone="success" aria-labelledby="vanilla-sent-title">
        <span class="hw-confirmation-icon"><span class="hw-icon" data-icon="checkmark-circle-02" aria-hidden="true"></span></span>
        <h1 class="hw-confirmation-title" id="vanilla-sent-title" tabindex="-1">${panel.title}</h1>
        <p class="hw-confirmation-description">${panel.description}</p>
        <p class="hw-confirmation-reference"><span>${panel.referenceLabel}</span> <bdi class="hw-confirmation-reference-value">${panel.reference}</bdi><span class="hw-copy" data-hw="copy-button" data-hw-text="${panel.reference}" data-hw-copied-message="${panel.copiedMessage}" data-hw-failed-message="${panel.failedMessage}"><button type="button" class="hw-button hw-icon-button" data-variant="ghost" data-size="md" aria-label="${panel.copyLabel}"><span class="hw-icon" data-icon="copy-01" aria-hidden="true"></span></button><span class="hw-copy-message"></span></span></p>
        <div class="hw-confirmation-content"><p>${field}: <bdi></bdi></p></div>
        <div class="hw-confirmation-actions"><button type="button" class="hw-button" data-variant="secondary" data-size="md">${again}</button></div>
      </section>`);
      root.querySelector('.hw-confirmation-content bdi')!.textContent = business;
      root.querySelector('.hw-confirmation-actions button')!.addEventListener('click', () => { ask(); root.querySelector('input')!.focus(); });
      root.querySelector<HTMLElement>('.hw-confirmation-title')!.focus();
    };
    ask();
    return () => cleanup();
  },
  react(root, { t }) {
    const { field, send, panel: content, again } = texts(t);
    function LicenceRequest() {
      const [business, setBusiness] = useState<string>();
      const panel = useRef<ConfirmationPanelHandle>(null), input = useRef<HTMLInputElement>(null), started = useRef(false);
      useEffect(() => {
        if (business !== undefined) { started.current = true; panel.current?.focus(); } else if (started.current) input.current?.focus();
      }, [business]);
      if (business === undefined)
        return h('form', { className: 'hw-stack', onSubmit: (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); setBusiness(businessOf(event.currentTarget)); } },
          h(TextField, { ref: input, label: field, name: 'business', required: true }), h(Button, { type: 'submit' }, send));
      return h(ConfirmationPanel, { ref: panel, ...content, actions: h(Button, { variant: 'secondary', onClick: () => setBusiness(undefined) }, again) }, h('p', null, `${field}: `, h('bdi', null, business)));
    }
    return mountReact(root, h(LicenceRequest));
  },
  vue(root, { t }) {
    const { field, send, panel: content, again } = texts(t);
    return mountVue(root, {
      setup() {
        const business = ref<string>(), panel = ref<{ focus(): void }>();
        const submit = async (event: Event) => { event.preventDefault(); business.value = businessOf(event.currentTarget); await nextTick(); panel.value!.focus(); };
        const restart = async () => { business.value = undefined; await nextTick(); root.querySelector('input')!.focus(); };
        return () => business.value === undefined
          ? vh('form', { class: 'hw-stack', onSubmit: submit }, [vh(VueTextField, { label: field, name: 'business', required: true }), vh(VueButton, { type: 'submit' }, () => send)])
          : vh(VueConfirmationPanel, { ref: panel, ...content }, { default: () => vh('p', [`${field}: `, vh('bdi', business.value)]), actions: () => vh(VueButton, { variant: 'secondary', onClick: restart }, () => again) });
      },
    });
  },
  angular(root, { t }) {
    const text = texts(t);
    @Component({
      selector: 'fixture-licence-request',
      standalone: true,
      imports: [HwButtonDirective, HwConfirmationPanelComponent, HwTextFieldComponent],
      template: `@if (business() === undefined) {<form class="hw-stack" (submit)="submit($event)"><hw-text-field [label]="text.field" name="business" [required]="true" /><button hwButton type="submit">{{ text.send }}</button></form>}
        @else {<hw-confirmation-panel [title]="text.panel.title" [description]="text.panel.description" [referenceLabel]="text.panel.referenceLabel" [reference]="text.panel.reference" [copyLabel]="text.panel.copyLabel" [copiedMessage]="text.panel.copiedMessage" [failedMessage]="text.panel.failedMessage">
          <p>{{ text.field }}: <bdi>{{ business() }}</bdi></p>
          <button hwButton hwConfirmationActions variant="secondary" (click)="restart()">{{ text.again }}</button>
        </hw-confirmation-panel>}`,
    })
    class FixtureLicenceRequest {
      readonly text = text;
      readonly business = signal<string | undefined>(undefined);
      @ViewChild(HwConfirmationPanelComponent) panel?: HwConfirmationPanelComponent;
      private readonly injector = inject(Injector);
      submit(event: Event) {
        event.preventDefault();
        this.business.set(businessOf(event.currentTarget));
        afterNextRender(() => this.panel!.focus(), { injector: this.injector });
      }
      restart() {
        this.business.set(undefined);
        afterNextRender(() => root.querySelector('input')!.focus(), { injector: this.injector });
      }
    }
    return mountAngular(root, FixtureLicenceRequest);
  },
};

export default fixture;
