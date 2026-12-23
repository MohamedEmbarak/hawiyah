// cookie-preferences-dialog: the question about cookies opens its settings in a dialog, with the details of each kind. A saved
// choice closes the dialog and the question. The same settings open again from a button that is always there, as in a footer.
import { Component, signal } from '@angular/core';
import { HwCookieConsentComponent, HwCookiePreferencesComponent, HwDialogComponent } from '@hawiyah/angular';
import { CookieConsent, CookiePreferences, Dialog } from '@hawiyah/react';
import { createCookieConsent, createCookiePreferences, createDialog } from '@hawiyah/vanilla';
import { CookieConsent as VueCookieConsent, CookiePreferences as VueCookiePreferences, Dialog as VueDialog } from '@hawiyah/vue';
import { useState } from 'react';
import { h as vh, shallowReactive } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase } from '../host';
import { categories, consentPage, consentTexts, settingsMarkup, settingsTexts } from '../shared/consent';
import { recorder } from '../shared/requests';

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const question = consentTexts(t), text = settingsTexts(t), record = recorder(root), page = consentPage(root, { t }), { list, buttons } = settingsMarkup(t, 'vanilla-detailed', { details: true });
    const button = (variant: string, label: string, attributes: string) => `<button type="button" class="hw-button" data-variant="${variant}" data-size="md" ${attributes}>${label}</button>`;
    html(page.place, `<section class="hw-cookie-consent" aria-labelledby="vanilla-question"><h2 id="vanilla-question">${question.title}</h2><p>${question.description}</p><div class="hw-button-group">${button('primary', question.acceptLabel, 'data-hw-consent="accepted"')}${button('primary', question.rejectLabel, 'data-hw-consent="rejected"')}${button('secondary', question.preferencesLabel, 'data-hw-dialog-open="vanilla-settings-dialog"')}</div></section>
      ${button('secondary', text.title, 'data-hw-dialog-open="vanilla-settings-dialog" data-settings')}
      <dialog class="hw-dialog" id="vanilla-settings-dialog" aria-labelledby="vanilla-settings-title"><header class="hw-dialog-header"><h2 id="vanilla-settings-title">${text.title}</h2><button type="button" class="hw-button" data-variant="ghost" data-size="md" aria-label="${text.closeLabel}" data-hw-dialog-close><span class="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true"></span></button></header><div class="hw-dialog-body"><section class="hw-cookie-preferences" aria-labelledby="vanilla-settings-title"><p>${text.description}</p>${list}${buttons}</section></div></dialog>`);
    const dialog = createDialog(page.place.querySelector('dialog')!);
    const consent = createCookieConsent(page.place.querySelector<HTMLElement>('.hw-cookie-consent')!, { finalFocus: page.finalFocus, onConsent: (choice) => record(choice), onOpenChange: (open) => record({ open }) });
    const settings = createCookiePreferences(page.place.querySelector<HTMLElement>('.hw-cookie-preferences')!, { onSave: (selected) => { record(selected); consent.setOpen(false); dialog.close(); } });
    return () => { settings.destroy(); consent.destroy(); dialog.destroy(); };
  },
  react(root, { t }) {
    const { title, description, acceptLabel, rejectLabel, preferencesLabel } = consentTexts(t), text = settingsTexts(t), record = recorder(root), page = consentPage(root, { t });
    function Fixture() {
      const [asked, setAsked] = useState(true), [open, setOpen] = useState(false);
      return h('div', null,
        h(CookieConsent, { title, description, acceptLabel, rejectLabel, preferencesLabel, onPreferences: () => setOpen(true), open: asked, finalFocus: page.finalFocus, onConsent: record, onOpenChange: (next: boolean) => { record({ open: next }); setAsked(next); } }),
        h('button', { type: 'button', className: 'hw-button', 'data-variant': 'secondary', 'data-size': 'md', 'data-settings': '', onClick: () => setOpen(true) }, text.title),
        h(Dialog, { title: text.title, closeLabel: text.closeLabel, open, onOpenChange: setOpen }, h(CookiePreferences, {
          'aria-label': text.title, description: text.description, categories: categories(t), requiredLabel: text.requiredLabel, confirmLabel: text.confirmLabel, rejectLabel: text.rejectLabel, acceptLabel: text.acceptLabel,
          renderDetails: ({ id }: { id: string }) => h('p', null, text.detailsOf(id)), getDetailsLabel: text.detailsLabel,
          onSave: (selected: string[]) => { record(selected); setAsked(false); setOpen(false); },
        })));
    }
    return mountReact(page.place, h(Fixture));
  },
  vue(root, { t }) {
    const { title, description, acceptLabel, rejectLabel, preferencesLabel } = consentTexts(t), text = settingsTexts(t), record = recorder(root), page = consentPage(root, { t }), state = shallowReactive({ asked: true, open: false });
    return mountVue(page.place, { render: () => vh('div', [
      vh(VueCookieConsent, { title, description, acceptLabel, rejectLabel, preferencesLabel, onPreferences: () => { state.open = true; }, open: state.asked, finalFocus: page.finalFocus, onConsent: record, 'onUpdate:open': (next: boolean) => { record({ open: next }); state.asked = next; } }),
      vh('button', { type: 'button', class: 'hw-button', 'data-variant': 'secondary', 'data-size': 'md', 'data-settings': '', onClick: () => { state.open = true; } }, text.title),
      vh(VueDialog, { title: text.title, closeLabel: text.closeLabel, open: state.open, 'onUpdate:open': (next: boolean) => { state.open = next; } }, () => vh(VueCookiePreferences, {
        'aria-label': text.title, description: text.description, categories: categories(t), requiredLabel: text.requiredLabel, confirmLabel: text.confirmLabel, rejectLabel: text.rejectLabel, acceptLabel: text.acceptLabel, getDetailsLabel: text.detailsLabel,
        onSave: (selected: string[]) => { record(selected); state.asked = false; state.open = false; },
      }, { details: ({ item }: { item: { id: string } }) => vh('p', text.detailsOf(item.id)) })),
    ]) });
  },
  angular(root, { t }) {
    const question = consentTexts(t), text = settingsTexts(t), record = recorder(root), page = consentPage(root, { t });
    @Component({
      selector: 'fixture-cookie-dialog',
      standalone: true,
      imports: [HwCookieConsentComponent, HwCookiePreferencesComponent, HwDialogComponent],
      template: `<hw-cookie-consent [title]="question.title" [description]="question.description" [acceptLabel]="question.acceptLabel" [rejectLabel]="question.rejectLabel" [preferencesLabel]="question.preferencesLabel" (preferencesRequested)="open.set(true)" [open]="asked()" [finalFocus]="finalFocus" (consent)="record($event)" (openChange)="record({open: $event}); asked.set($event)" />
        <button type="button" class="hw-button" data-variant="secondary" data-size="md" data-settings (click)="open.set(true)">{{ text.title }}</button>
        <ng-template #details let-kind><p>{{ text.detailsOf(kind.id) }}</p></ng-template>
        <hw-dialog [title]="text.title" [closeLabel]="text.closeLabel" [open]="open()" (openChange)="open.set($event)"><hw-cookie-preferences [attr.aria-label]="text.title" [description]="text.description" [categories]="kinds" [requiredLabel]="text.requiredLabel" [confirmLabel]="text.confirmLabel" [rejectLabel]="text.rejectLabel" [acceptLabel]="text.acceptLabel" [detailsTemplate]="details" [getDetailsLabel]="text.detailsLabel" (saved)="save($event)" /></hw-dialog>`,
    })
    class FixtureCookieDialog {
      question = question; text = text; record = record; kinds = categories(t); finalFocus = page.finalFocus;
      readonly asked = signal(true); readonly open = signal(false);
      save(selected: string[]) { record(selected); this.asked.set(false); this.open.set(false); }
    }
    return mountAngular(page.place, FixtureCookieDialog);
  },
};

export default fixture;
