// summary-list-remove: rows that the reader removes from a request. The first list removes a row at once; one of its rows
// is required and has only a link, so it is passed over when focus moves on. The second list asks first, in a dialog, and
// the application removes the row in the same turn in which it closes the dialog, while focus is still inside it.
import { Component, signal } from '@angular/core';
import { HwButtonDirective, HwDialogComponent, HwSummaryCardComponent, HwSummaryListComponent, type HwSummaryListActionEvent } from '@hawiyah/angular';
import type { SummaryListItem } from '@hawiyah/core';
import { Button, Dialog, SummaryCard, SummaryList } from '@hawiyah/react';
import { createDialog, createSummaryList } from '@hawiyah/vanilla';
import { Button as VueButton, Dialog as VueDialog, SummaryCard as VueSummaryCard, SummaryList as VueSummaryList } from '@hawiyah/vue';
import { useState } from 'react';
import { defineComponent, h as vh, ref } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

const texts = (t: FixtureContext['t']) => {
  const remove = { value: 'remove', label: t('Remove', 'حذف') };
  const files: SummaryListItem[] = [
    { id: 'lease', term: t('Lease contract', 'عقد الإيجار'), value: 'lease-contract-2026.pdf', actions: [remove] },
    { id: 'plan', term: t('Site plan', 'مخطط الموقع'), value: 'site-plan.pdf', actions: [{ value: 'replace', label: t('Replace', 'استبدال'), href: '#plan' }] },
    { id: 'photo', term: t('Photo of the front', 'صورة الواجهة'), value: 'front.jpg', actions: [remove] },
    { id: 'approval', term: t('Approval of the owner', 'موافقة المالك'), value: 'approval.pdf', actions: [remove] },
  ];
  const branches: SummaryListItem[] = [
    { id: 'north', term: t('North branch', 'الفرع الشمالي'), value: t('Hittin district', 'حي حطين'), actions: [remove] },
    { id: 'south', term: t('South branch', 'الفرع الجنوبي'), value: t('Al-Shifa district', 'حي الشفا'), actions: [remove] },
  ];
  return {
    files,
    branches,
    filesTitle: t('Attachments', 'المرفقات'),
    branchesTitle: t('Branches', 'الفروع'),
    missingMessage: t('Not provided', 'لم تُدخل'),
    getActionLabel: (action: { label: string }, item: { term: string }) => `${action.label} ${t(item.term.toLowerCase(), item.term)}`,
    question: t('Remove this branch?', 'حذف هذا الفرع؟'),
    consequence: t('The branch is taken out of the request. You can add it again before you send the request.', 'يُحذف الفرع من الطلب، ويمكنك إضافته مرة أخرى قبل إرسال الطلب.'),
    close: t('Close', 'إغلاق'),
    keep: t('Keep the branch', 'إبقاء الفرع'),
    confirm: t('Remove the branch', 'حذف الفرع'),
  };
};
const without = (items: readonly SummaryListItem[], id: string) => items.filter((item) => item.id !== id);

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const text = texts(t);
    const card = (id: string, title: string, items: readonly SummaryListItem[]) =>
      `<section class="hw-card hw-summary-card" aria-labelledby="vanilla-${id}-title"><div class="hw-summary-card-header"><h3 class="hw-summary-card-title" id="vanilla-${id}-title">${title}</h3></div><dl class="hw-summary-list" id="vanilla-${id}">${items
        .map((item) => `<div class="hw-summary-row" data-hw-item="${item.id}"><dt class="hw-summary-term">${item.term}</dt><dd class="hw-summary-value"><bdi>${item.value}</bdi></dd><dd class="hw-summary-actions">${item.actions!.map((action) => (action.href ? `<a class="hw-link" href="${action.href}">${action.label}</a>` : `<button type="button" class="hw-button" data-variant="link" data-hw-action="${action.value}">${action.label}</button>`)).join('')}</dd></div>`)
        .join('')}</dl></section>`;
    html(
      root,
      `<div class="hw-stack">${card('files', text.filesTitle, text.files)}${card('branches', text.branchesTitle, text.branches)}
        <dialog class="hw-dialog" aria-labelledby="vanilla-question">
          <header class="hw-dialog-header"><h2 id="vanilla-question">${text.question}</h2><button type="button" class="hw-button" data-variant="ghost" data-hw-dialog-close aria-label="${text.close}"><span class="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true"></span></button></header>
          <div class="hw-dialog-body"><p>${text.consequence}</p></div>
          <footer class="hw-dialog-footer"><button type="button" class="hw-button" data-variant="secondary" data-size="md" data-hw-dialog-close>${text.keep}</button><button type="button" class="hw-button" data-variant="danger" data-size="md" data-fixture-confirm>${text.confirm}</button></footer>
        </dialog>
      </div>`,
    );
    const files = root.querySelector<HTMLElement>('#vanilla-files')!, branches = root.querySelector<HTMLElement>('#vanilla-branches')!;
    const remove = (list: HTMLElement, id: string) => list.querySelector(`[data-hw-item="${id}"]`)?.remove();
    const dialog = createDialog(root.querySelector('dialog')!);
    let pending = '';
    const filesList = createSummaryList(files, { getActionLabel: text.getActionLabel, onAction: ({ item }) => remove(files, item) });
    const branchesList = createSummaryList(branches, { getActionLabel: text.getActionLabel, onAction: ({ item }) => { pending = item; dialog.show(); } });
    root.querySelector('[data-fixture-confirm]')!.addEventListener('click', () => { remove(branches, pending); branchesList.refresh(); dialog.close(); });
    return () => { filesList.destroy(); branchesList.destroy(); dialog.destroy(); };
  },
  react(root, { t }) {
    const text = texts(t);
    const { missingMessage, getActionLabel } = text;
    function App() {
      const [files, setFiles] = useState(text.files);
      const [branches, setBranches] = useState(text.branches);
      const [pending, setPending] = useState<string>();
      const confirm = () => { setBranches((items) => without(items, pending!)); setPending(undefined); };
      return h(
        'div',
        { className: 'hw-stack' },
        h(SummaryCard, { title: text.filesTitle }, h(SummaryList, { items: files, missingMessage, getActionLabel, onAction: ({ item }) => setFiles((items) => without(items, item)) })),
        h(SummaryCard, { title: text.branchesTitle }, h(SummaryList, { items: branches, missingMessage, getActionLabel, onAction: ({ item }) => setPending(item) })),
        h(
          Dialog,
          {
            open: pending !== undefined,
            onOpenChange: (open: boolean) => { if (!open) setPending(undefined); },
            title: text.question,
            closeLabel: text.close,
            footer: [h(Button, { key: 'keep', variant: 'secondary', onClick: () => setPending(undefined) }, text.keep), h(Button, { key: 'confirm', variant: 'danger', onClick: confirm }, text.confirm)],
          },
          h('p', null, text.consequence),
        ),
      );
    }
    return mountReact(root, h(App));
  },
  vue(root, { t }) {
    const text = texts(t);
    const { missingMessage, getActionLabel } = text;
    return mountVue(
      root,
      defineComponent(() => {
        const files = ref(text.files), branches = ref(text.branches), pending = ref<string>();
        const confirm = () => { branches.value = without(branches.value, pending.value!); pending.value = undefined; };
        return () =>
          vh('div', { class: 'hw-stack' }, [
            vh(VueSummaryCard, { title: text.filesTitle }, () => vh(VueSummaryList, { items: files.value, missingMessage, getActionLabel, onAction: ({ item }: HwSummaryListActionEvent) => { files.value = without(files.value, item); } })),
            vh(VueSummaryCard, { title: text.branchesTitle }, () => vh(VueSummaryList, { items: branches.value, missingMessage, getActionLabel, onAction: ({ item }: HwSummaryListActionEvent) => { pending.value = item; } })),
            vh(VueDialog, { open: pending.value !== undefined, 'onUpdate:open': (open: boolean) => { if (!open) pending.value = undefined; }, title: text.question, closeLabel: text.close }, {
              default: () => vh('p', text.consequence),
              footer: () => [vh(VueButton, { variant: 'secondary', onClick: () => { pending.value = undefined; } }, () => text.keep), vh(VueButton, { variant: 'danger', onClick: confirm }, () => text.confirm)],
            }),
          ]);
      }),
    );
  },
  angular(root, { t }) {
    const text = texts(t);
    @Component({
      selector: 'fixture-summary-list-remove',
      standalone: true,
      imports: [HwButtonDirective, HwDialogComponent, HwSummaryCardComponent, HwSummaryListComponent],
      template: `<div class="hw-stack">
        <hw-summary-card [title]="text.filesTitle"><hw-summary-list [items]="files()" [missingMessage]="text.missingMessage" [getActionLabel]="text.getActionLabel" (action)="removeFile($event)" /></hw-summary-card>
        <hw-summary-card [title]="text.branchesTitle"><hw-summary-list [items]="branches()" [missingMessage]="text.missingMessage" [getActionLabel]="text.getActionLabel" (action)="pending.set($event.item)" /></hw-summary-card>
        <hw-dialog [open]="pending() !== undefined" (openChange)="$event || pending.set(undefined)" [title]="text.question" [closeLabel]="text.close">
          <p>{{ text.consequence }}</p>
          <ng-container hwDialogFooter><button hwButton variant="secondary" (click)="pending.set(undefined)">{{ text.keep }}</button><button hwButton variant="danger" (click)="confirm()">{{ text.confirm }}</button></ng-container>
        </hw-dialog>
      </div>`,
    })
    class FixtureSummaryListRemove {
      text = text;
      files = signal<SummaryListItem[]>(text.files);
      branches = signal<SummaryListItem[]>(text.branches);
      pending = signal<string | undefined>(undefined);
      removeFile({ item }: HwSummaryListActionEvent) { this.files.update((items) => without(items, item)); }
      confirm() { this.branches.update((items) => without(items, this.pending()!)); this.pending.set(undefined); }
    }
    return mountAngular(root, FixtureSummaryListRemove);
  },
};

export default fixture;
