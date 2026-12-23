// cookie-preferences: the kinds of cookies on a page, one of them switched on by the reader before. The application sends the
// choice to a server, which answers when a test presses its button. A saved choice shows its message with "undo" and "hide".
import { Component, signal } from '@angular/core';
import { HwCookiePreferencesComponent } from '@hawiyah/angular';
import { CookiePreferences } from '@hawiyah/react';
import type { ConsentStatus } from '@hawiyah/react';
import { createCookiePreferences } from '@hawiyah/vanilla';
import { CookiePreferences as VueCookiePreferences } from '@hawiyah/vue';
import { useEffect, useState } from 'react';
import { h as vh, shallowReactive } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase } from '../host';
import { categories, consentPage, savedOf, settingsMarkup, settingsTexts } from '../shared/consent';
import { recorder } from '../shared/requests';

const before = ['comfort'];
const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const text = settingsTexts(t), record = recorder(root), page = consentPage(root, { t }), { list, buttons } = settingsMarkup(t, 'vanilla-kind', { on: before });
    const after = (label: string, attribute: string) => `<button type="button" class="hw-button" data-variant="secondary" data-size="md" ${attribute}>${label}</button>`;
    html(page.place, `<section class="hw-cookie-preferences" aria-labelledby="vanilla-settings"><h2 id="vanilla-settings">${text.title}</h2><p>${text.description}</p><a class="hw-link" href="#policy">${text.policyLabel}</a>${list}<p class="hw-error" hidden>${text.errorMessage}</p>${buttons}<p class="hw-cookie-consent-message" tabindex="-1" hidden></p><div class="hw-button-group" hidden>${after(text.undoLabel, 'data-hw-consent-undo')}${after(text.hideLabel, 'data-hw-consent-hide')}</div></section>`);
    const settings = createCookiePreferences(page.place.querySelector<HTMLElement>('.hw-cookie-preferences')!, {
      status: 'idle', loadingMessage: text.loadingMessage, finalFocus: page.finalFocus,
      onSelectedChange: (selected) => record({ selected }), onSave: (selected) => { record(selected); settings.setStatus('loading'); }, onUndo: () => record('undo'), onOpenChange: (open) => record({ open }),
    });
    page.onAnswer((status) => { if (status === 'success') settings.setStatus('success', savedOf(t, settings.selected)); else settings.setStatus('error'); });
    return () => settings.destroy();
  },
  react(root, { t }) {
    const { title, description, policyLabel, requiredLabel, confirmLabel, rejectLabel, acceptLabel, loadingMessage, errorMessage, hideLabel, undoLabel } = settingsTexts(t), record = recorder(root), page = consentPage(root, { t });
    function Fixture() {
      const [status, setStatus] = useState<ConsentStatus>('idle'), [selected, setSelected] = useState<string[]>(before);
      useEffect(() => page.onAnswer(setStatus));
      return h(CookiePreferences, {
        title, description, policyLabel, policyHref: '#policy', categories: categories(t), requiredLabel, confirmLabel, rejectLabel, acceptLabel, loadingMessage, errorMessage, hideLabel, undoLabel, status, selected, successMessage: savedOf(t, selected), finalFocus: page.finalFocus,
        onSelectedChange: (next: string[]) => { record({ selected: next }); setSelected(next); }, onSave: (next: string[]) => { record(next); setStatus('loading'); }, onUndo: () => { record('undo'); setStatus('idle'); }, onOpenChange: (open: boolean) => record({ open }),
      });
    }
    return mountReact(page.place, h(Fixture));
  },
  vue(root, { t }) {
    const { title, description, policyLabel, requiredLabel, confirmLabel, rejectLabel, acceptLabel, loadingMessage, errorMessage, hideLabel, undoLabel } = settingsTexts(t), record = recorder(root), page = consentPage(root, { t });
    const state = shallowReactive<{ status: ConsentStatus; selected: string[] }>({ status: 'idle', selected: before });
    page.onAnswer((status) => { state.status = status; });
    return mountVue(page.place, { render: () => vh(VueCookiePreferences, {
      title, description, policyLabel, policyHref: '#policy', categories: categories(t), requiredLabel, confirmLabel, rejectLabel, acceptLabel, loadingMessage, errorMessage, hideLabel, undoLabel, status: state.status, selected: state.selected, successMessage: savedOf(t, state.selected), finalFocus: page.finalFocus,
      'onUpdate:selected': (selected: string[]) => { record({ selected }); state.selected = selected; }, onSave: (selected: string[]) => { record(selected); state.status = 'loading'; }, onUndo: () => { record('undo'); state.status = 'idle'; }, 'onUpdate:open': (open: boolean) => record({ open }),
    }) });
  },
  angular(root, { t }) {
    const text = settingsTexts(t), record = recorder(root), page = consentPage(root, { t });
    @Component({
      selector: 'fixture-cookie-preferences',
      standalone: true,
      imports: [HwCookiePreferencesComponent],
      template: `<hw-cookie-preferences [title]="text.title" [description]="text.description" [policyLabel]="text.policyLabel" policyHref="#policy" [categories]="kinds" [requiredLabel]="text.requiredLabel" [confirmLabel]="text.confirmLabel" [rejectLabel]="text.rejectLabel" [acceptLabel]="text.acceptLabel" [loadingMessage]="text.loadingMessage" [errorMessage]="text.errorMessage" [hideLabel]="text.hideLabel" [undoLabel]="text.undoLabel" [status]="status()" [successMessage]="saved()" [finalFocus]="finalFocus" [selected]="selected()" (selectedChange)="choose($event)" (saved)="save($event)" (undone)="undo()" (openChange)="record({open: $event})" />`,
    })
    class FixtureCookiePreferences {
      text = text; record = record; kinds = categories(t); finalFocus = page.finalFocus;
      readonly status = signal<ConsentStatus>('idle'); readonly selected = signal<readonly string[]>(before);
      constructor() { page.onAnswer((status) => this.status.set(status)); }
      saved() { return savedOf(t, this.selected()); }
      choose(selected: string[]) { record({ selected }); this.selected.set(selected); }
      save(selected: string[]) { record(selected); this.status.set('loading'); }
      undo() { record('undo'); this.status.set('idle'); }
    }
    return mountAngular(page.place, FixtureCookiePreferences);
  },
};

export default fixture;
