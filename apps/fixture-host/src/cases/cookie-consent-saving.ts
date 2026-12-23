// cookie-consent-saving: the application sends the choice to a server and holds the status. The server answers when a test
// presses its button. A saved choice shows its message with "undo" and "hide", and a reload does not ask again.
import { Component, signal } from '@angular/core';
import { HwCookieConsentComponent } from '@hawiyah/angular';
import { CookieConsent } from '@hawiyah/react';
import type { ConsentStatus } from '@hawiyah/react';
import { createCookieConsent } from '@hawiyah/vanilla';
import { CookieConsent as VueCookieConsent } from '@hawiyah/vue';
import { useEffect, useState } from 'react';
import { h as vh, shallowReactive } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase } from '../host';
import { answerOf, consentPage, consentTexts } from '../shared/consent';
import { recorder } from '../shared/requests';

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const text = consentTexts(t), record = recorder(root), page = consentPage(root, { t });
    const button = (variant: string, label: string, attributes: string) => `<button type="button" class="hw-button" data-variant="${variant}" data-size="md" ${attributes}>${label}</button>`;
    html(page.place, `<section class="hw-cookie-consent" aria-labelledby="vanilla-saving"${page.stored() ? ' hidden' : ''}><h2 id="vanilla-saving">${text.title}</h2><p>${text.description}</p><p class="hw-error" hidden>${text.errorMessage}</p><div class="hw-button-group">${button('primary', text.acceptLabel, 'data-hw-consent="accepted"')}${button('secondary', text.rejectLabel, 'data-hw-consent="rejected"')}</div><p class="hw-cookie-consent-message" tabindex="-1" hidden></p><div class="hw-button-group" hidden>${button('secondary', text.undoLabel, 'data-hw-consent-undo')}${button('secondary', text.hideLabel, 'data-hw-consent-hide')}</div></section>`);
    let asked = '';
    const consent = createCookieConsent(page.place.querySelector<HTMLElement>('.hw-cookie-consent')!, {
      open: !page.stored(), status: 'idle', loadingMessage: text.loadingMessage, finalFocus: page.finalFocus,
      onConsent: (choice) => { record(choice); asked = choice; consent.setStatus('loading'); },
      onUndo: () => { record('undo'); page.store(null); },
      onOpenChange: (open) => record({ open }),
    });
    page.onAnswer((status) => { if (status === 'success') { page.store(asked); consent.setStatus('success', answerOf(t, asked)); } else consent.setStatus('error'); });
    return () => consent.destroy();
  },
  react(root, { t }) {
    const { title, description, acceptLabel, rejectLabel, loadingMessage, errorMessage, hideLabel, undoLabel } = consentTexts(t), record = recorder(root), page = consentPage(root, { t }), stored = page.stored();
    function Fixture() {
      const [status, setStatus] = useState<ConsentStatus>('idle'), [asked, setAsked] = useState('');
      useEffect(() => page.onAnswer((answer) => { if (answer === 'success') page.store(asked); setStatus(answer); }));
      return h(CookieConsent, {
        title, description, acceptLabel, rejectLabel, status, loadingMessage, errorMessage, hideLabel, undoLabel, successMessage: answerOf(t, asked), defaultOpen: !stored, finalFocus: page.finalFocus,
        onConsent: (choice: string) => { record(choice); setAsked(choice); setStatus('loading'); },
        onUndo: () => { record('undo'); page.store(null); setStatus('idle'); },
        onOpenChange: (open: boolean) => record({ open }),
      });
    }
    return mountReact(page.place, h(Fixture));
  },
  vue(root, { t }) {
    const { title, description, acceptLabel, rejectLabel, loadingMessage, errorMessage, hideLabel, undoLabel } = consentTexts(t), record = recorder(root), page = consentPage(root, { t }), stored = page.stored();
    const state = shallowReactive<{ status: ConsentStatus; asked: string }>({ status: 'idle', asked: '' });
    page.onAnswer((status) => { if (status === 'success') page.store(state.asked); state.status = status; });
    return mountVue(page.place, { render: () => vh(VueCookieConsent, {
      title, description, acceptLabel, rejectLabel, status: state.status, loadingMessage, errorMessage, hideLabel, undoLabel, successMessage: answerOf(t, state.asked), defaultOpen: !stored, finalFocus: page.finalFocus,
      onConsent: (choice: string) => { record(choice); state.asked = choice; state.status = 'loading'; },
      onUndo: () => { record('undo'); page.store(null); state.status = 'idle'; },
      'onUpdate:open': (open: boolean) => record({ open }),
    }) });
  },
  angular(root, { t }) {
    const text = consentTexts(t), record = recorder(root), page = consentPage(root, { t }), stored = page.stored();
    @Component({
      selector: 'fixture-consent-saving',
      standalone: true,
      imports: [HwCookieConsentComponent],
      template: `<hw-cookie-consent [title]="text.title" [description]="text.description" [acceptLabel]="text.acceptLabel" [rejectLabel]="text.rejectLabel" [status]="status()" [loadingMessage]="text.loadingMessage" [errorMessage]="text.errorMessage" [hideLabel]="text.hideLabel" [undoLabel]="text.undoLabel" [successMessage]="answer()" [open]="open" [finalFocus]="finalFocus" (consent)="choose($event)" (undone)="undo()" (openChange)="record({open: $event})" />`,
    })
    class FixtureConsentSaving {
      text = text; record = record; open = !stored; finalFocus = page.finalFocus;
      readonly status = signal<ConsentStatus>('idle'); readonly asked = signal('');
      constructor() { page.onAnswer((status) => { if (status === 'success') page.store(this.asked()); this.status.set(status); }); }
      answer() { return answerOf(t, this.asked()); }
      choose(choice: string) { record(choice); this.asked.set(choice); this.status.set('loading'); }
      undo() { record('undo'); page.store(null); this.status.set('idle'); }
    }
    return mountAngular(page.place, FixtureConsentSaving);
  },
};

export default fixture;
