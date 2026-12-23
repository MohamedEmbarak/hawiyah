// overlay-content: when the content of an overlay is in the page, and when its movement has ended. A popover and a dialog have
// their content while they are open (mount="active"), a drawer from its first opening on (mount="visited"). A spinner in the
// popover and in the dialog moves without an end. A menu and a tooltip stand beside them. The markup of the vanilla page is
// that of the application, so its content is always there. What the application heard stands below the buttons.
import { Component, signal } from '@angular/core';
import { HwButtonDirective, HwDialogComponent, HwDialogContentDirective, HwDrawerComponent, HwMenuComponent, HwPopoverComponent, HwPopoverContentDirective, HwSpinnerComponent, HwTooltipComponent, HwTooltipTriggerDirective } from '@hawiyah/angular';
import { Button, Dialog, Drawer, Menu, Popover, Spinner, Tooltip } from '@hawiyah/react';
import { createDialog, createDrawer, createPopover, enhance } from '@hawiyah/vanilla';
import * as vue from '@hawiyah/vue';
import { useState } from 'react';
import { h as vh, ref } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

const texts = ({ t }: FixtureContext) => ({
  popover: { open: t('History', 'السجل'), field: t('Search the history', 'البحث في السجل') },
  dialog: { open: t('Add a file', 'إضافة ملف'), title: t('New file', 'ملف جديد'), field: t('Name', 'الاسم') },
  drawer: { open: t('Filter', 'تصفية'), title: t('Filters', 'المرشحات'), field: t('City', 'المدينة') },
  close: t('Close', 'إغلاق'), working: t('Loading', 'جارٍ التحميل'),
  actions: t('Actions', 'الإجراءات'), items: [{ value: 'copy', label: t('Copy', 'نسخ') }, { value: 'print', label: t('Print', 'طباعة') }],
  help: t('Help', 'مساعدة'), hint: t('PDF up to 5 MB', 'ملف PDF حتى 5 ميجابايت'),
});
const kinds = ['dialog', 'drawer'] as const;

const fixture: FixtureCase = {
  vanilla(root, context) {
    const text = texts(context), button = (label: string, attributes: string) => `<button class="hw-button" type="button" data-variant="secondary" data-size="md" ${attributes}>${label}</button>`;
    const field = (label: string, attributes = '') => `<label class="hw-field"><span class="hw-label">${label}</span><input class="hw-input" ${attributes}></label>`, spinner = `<span class="hw-spinner" role="status" aria-label="${text.working}"></span>`;
    html(root, `<div class="hw-stack"><div class="fixture-row">
      <div class="hw-popover">${button(text.popover.open, 'data-hw-trigger')}<div class="hw-popover-panel" data-hw-panel role="region" aria-label="${text.popover.open}" hidden>${spinner}${field(text.popover.field)}</div></div>
      ${kinds.map(kind => `${button(text[kind].open, `aria-haspopup="dialog" data-hw-dialog-open="vanilla-${kind}"`)}<dialog class="hw-dialog${kind === 'drawer' ? ' hw-drawer' : ''}" id="vanilla-${kind}"${kind === 'drawer' ? ' data-side="end"' : ''} aria-labelledby="vanilla-${kind}-title">
        <header class="hw-dialog-header"><h2 id="vanilla-${kind}-title">${text[kind].title}</h2><button class="hw-button" type="button" data-variant="ghost" data-size="md" aria-label="${text.close}" data-hw-dialog-close><span class="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true"></span></button></header>
        <div class="hw-dialog-body">${kind === 'dialog' ? spinner : ''}${field(text[kind].field, 'autofocus')}</div>
      </dialog>`).join('')}
      <div class="hw-menu" data-hw="menu">${button(text.actions, 'data-hw-trigger')}<div class="hw-menu-content" data-hw-panel aria-label="${text.actions}" hidden>${text.items.map(({ value, label }) => `<button class="hw-menu-item" type="button" data-value="${value}">${label}</button>`).join('')}</div></div>
      <span data-hw="tooltip">${button(text.help, 'data-hw-tooltip-trigger')}<span class="hw-tooltip" role="tooltip" hidden>${text.hint}</span></span>
    </div><output></output></div>`);
    const output = root.querySelector('output')!, hears = (name: string) => ({
      onOpenChange: (open: boolean) => { output.textContent = `${output.textContent} ${name}:${open}`.trim(); }, onOpenChangeComplete: (open: boolean) => { output.textContent = `${output.textContent} ${name}:${open}:complete`.trim(); },
    });
    const controllers = [createPopover(root.querySelector<HTMLElement>('.hw-popover')!, hears('popover')), createDialog(root.querySelector<HTMLDialogElement>('#vanilla-dialog')!, hears('dialog')), createDrawer(root.querySelector<HTMLDialogElement>('#vanilla-drawer')!, hears('drawer'))], end = enhance(root);
    return () => { end(); for (const controller of controllers) controller.destroy(); };
  },
  react(root, context) {
    const text = texts(context), field = (label: string, autoFocus = false) => h('label', { className: 'hw-field' }, h('span', { className: 'hw-label' }, label), h('input', { className: 'hw-input', autoFocus })), trigger = (label: string) => h(Button, { variant: 'secondary' }, label);
    function App() {
      const [log, setLog] = useState(''), note = (word: string) => setLog(before => `${before} ${word}`.trim());
      const hears = (name: string) => ({ onOpenChange: (open: boolean) => note(`${name}:${open}`), onOpenChangeComplete: (open: boolean) => note(`${name}:${open}:complete`) });
      return h('div', { className: 'hw-stack' }, h('div', { className: 'fixture-row' },
        h(Popover, { mount: 'active', label: text.popover.open, trigger: trigger(text.popover.open), ...hears('popover') }, h(Spinner, { label: text.working }), field(text.popover.field)),
        h(Dialog, { mount: 'active', title: text.dialog.title, closeLabel: text.close, trigger: trigger(text.dialog.open), ...hears('dialog') }, h(Spinner, { label: text.working }), field(text.dialog.field, true)),
        h(Drawer, { mount: 'visited', title: text.drawer.title, closeLabel: text.close, trigger: trigger(text.drawer.open), ...hears('drawer') }, field(text.drawer.field, true)),
        h(Menu, { label: text.actions, items: text.items, trigger: trigger(text.actions) }), h(Tooltip, { content: text.hint, children: trigger(text.help) })), h('output', null, log));
    }
    return mountReact(root, h(App));
  },
  vue(root, context) {
    const text = texts(context), log = ref(''), note = (word: string) => { log.value = `${log.value} ${word}`.trim(); }, secondary = { variant: 'secondary' } as const;
    const hears = (name: string) => ({ 'onUpdate:open': (open: boolean) => note(`${name}:${open}`), onOpenChangeComplete: (open: boolean) => note(`${name}:${open}:complete`) });
    const field = (label: string, autofocus = false) => vh('label', { class: 'hw-field' }, [vh('span', { class: 'hw-label' }, label), vh('input', { class: 'hw-input', autofocus: autofocus || undefined })]), spinner = () => vh(vue.Spinner, { label: text.working });
    const trigger = (label: string) => ({ attrs }: { attrs: Record<string, unknown> }) => vh(vue.Button, { ...secondary, ...attrs }, () => label);
    return mountVue(root, { render: () => vh('div', { class: 'hw-stack' }, [vh('div', { class: 'fixture-row' }, [
      vh(vue.Popover, { mount: 'active', label: text.popover.open, ...hears('popover') }, { trigger: trigger(text.popover.open), default: () => [spinner(), field(text.popover.field)] }),
      vh(vue.Dialog, { mount: 'active', title: text.dialog.title, closeLabel: text.close, ...hears('dialog') }, { trigger: trigger(text.dialog.open), default: () => [spinner(), field(text.dialog.field, true)] }),
      vh(vue.Drawer, { mount: 'visited', title: text.drawer.title, closeLabel: text.close, ...hears('drawer') }, { trigger: trigger(text.drawer.open), default: () => field(text.drawer.field, true) }),
      vh(vue.Menu, { label: text.actions, triggerLabel: text.actions, items: text.items }), vh(vue.Tooltip, { content: text.hint }, () => vh(vue.Button, secondary, () => text.help)),
    ]), vh('output', log.value)]) });
  },
  angular(root, context) {
    @Component({
      selector: 'fixture-overlay-content',
      standalone: true,
      imports: [HwButtonDirective, HwDialogComponent, HwDialogContentDirective, HwDrawerComponent, HwMenuComponent, HwPopoverComponent, HwPopoverContentDirective, HwSpinnerComponent, HwTooltipComponent, HwTooltipTriggerDirective],
      template: `<div class="hw-stack"><div class="fixture-row">
        <hw-popover mount="active" [label]="text.popover.open" [triggerLabel]="text.popover.open" (openChange)="note('popover:' + $event)" (openChangeCompleted)="note('popover:' + $event + ':complete')">
          <ng-template hwPopoverContent><hw-spinner [label]="text.working" /><label class="hw-field"><span class="hw-label">{{ text.popover.field }}</span><input class="hw-input"></label></ng-template>
        </hw-popover>
        <button hwButton type="button" variant="secondary" aria-haspopup="dialog" (click)="dialog.show()">{{ text.dialog.open }}</button>
        <hw-dialog #dialog mount="active" [title]="text.dialog.title" [closeLabel]="text.close" (openChange)="note('dialog:' + $event)" (openChangeCompleted)="note('dialog:' + $event + ':complete')">
          <ng-template hwDialogContent><hw-spinner [label]="text.working" /><label class="hw-field"><span class="hw-label">{{ text.dialog.field }}</span><input class="hw-input" autofocus></label></ng-template>
        </hw-dialog>
        <button hwButton type="button" variant="secondary" aria-haspopup="dialog" (click)="drawer.show()">{{ text.drawer.open }}</button>
        <hw-drawer #drawer mount="visited" [title]="text.drawer.title" [closeLabel]="text.close" (openChange)="note('drawer:' + $event)" (openChangeCompleted)="note('drawer:' + $event + ':complete')">
          <ng-template hwDrawerContent><label class="hw-field"><span class="hw-label">{{ text.drawer.field }}</span><input class="hw-input" autofocus></label></ng-template>
        </hw-drawer>
        <hw-menu [label]="text.actions" [triggerLabel]="text.actions" [items]="text.items" />
        <hw-tooltip [content]="text.hint"><button hwTooltipTrigger hwButton type="button" variant="secondary">{{ text.help }}</button></hw-tooltip>
      </div><output>{{ log() }}</output></div>`,
    })
    class FixtureOverlayContent {
      readonly text = texts(context);
      readonly log = signal('');
      note(word: string) { this.log.update(before => `${before} ${word}`.trim()); }
    }
    return mountAngular(root, FixtureOverlayContent);
  },
};

export default fixture;
