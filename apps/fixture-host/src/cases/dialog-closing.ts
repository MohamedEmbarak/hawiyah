// dialog-closing: a dialog and a drawer that hold everything that has an Escape, a cancel event or a movement of its own: a
// menu, a tooltip, a search field, a popover of the browser, a file input, a form that closes, a second dialog, and an area
// that scrolls sideways. A checkbox lets the application refuse every close request, and a button takes the whole dialog out
// of the page. The page below is long, and what the application heard stands in it.
import { NgTemplateOutlet } from '@angular/common';
import { Component, signal } from '@angular/core';
import { HwButtonDirective, HwDialogComponent, HwDrawerComponent, HwMenuComponent, HwSearchFieldComponent, HwTooltipComponent, HwTooltipTriggerDirective } from '@hawiyah/angular';
import { Button, Dialog, Drawer, Menu, SearchField, Tooltip, type CloseRequest } from '@hawiyah/react';
import { createDialog, createDrawer, enhance } from '@hawiyah/vanilla';
import * as vue from '@hawiyah/vue';
import { useRef, useState } from 'react';
import { h as vh, ref } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

const kinds = ['dialog', 'drawer'] as const;
type Kind = (typeof kinds)[number];
const texts = ({ t }: FixtureContext) => ({
  open: { dialog: t('Open the dialog', 'فتح الحوار'), drawer: t('Open the drawer', 'فتح الدرج') }, title: { dialog: t('Attachments', 'المرفقات'), drawer: t('Filters', 'المرشحات') },
  close: t('Close', 'إغلاق'), keep: t('Keep it open', 'إبقاؤه مفتوحًا'), note: t('Add the files of the request.', 'أضف ملفات الطلب.'), name: t('Name', 'الاسم'),
  actions: t('Actions', 'الإجراءات'), items: [{ value: 'rename', label: t('Rename', 'إعادة تسمية') }, { value: 'copy', label: t('Copy', 'نسخ') }],
  help: t('Help', 'مساعدة'), hint: t('PDF up to 5 MB', 'ملف PDF حتى 5 ميجابايت'), search: t('Search', 'بحث'), clear: t('Clear the search', 'مسح البحث'),
  more: t('More', 'المزيد'), details: t('Files are checked first.', 'تُفحص الملفات أولًا.'), file: t('File', 'ملف'), rules: t('Rules', 'الضوابط'),
  wide: t('Name, type, size, owner, date, state and place of every file', 'اسم كل ملف ونوعه وحجمه ومالكه وتاريخه وحالته ومكانه'),
  ask: t('Remove', 'حذف'), sure: t('Remove the file?', 'حذف الملف؟'), yes: t('Yes', 'نعم'), save: t('Save', 'حفظ'), leave: t('Take it away', 'إزالته من الصفحة'),
});
const wide = { overflowX: 'auto', whiteSpace: 'nowrap', inlineSize: '10rem' } as const;
const wideStyle = 'overflow-x: auto; white-space: nowrap; inline-size: 10rem';

const fixture: FixtureCase = {
  vanilla(root, context) {
    const text = texts(context);
    const button = (label: string, attributes = '') => `<button class="hw-button" type="button" data-variant="secondary" data-size="md" ${attributes}>${label}</button>`;
    const close = `<button class="hw-button" type="button" data-variant="ghost" data-size="md" aria-label="${text.close}" data-hw-dialog-close><span class="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true"></span></button>`;
    html(root, `<div class="hw-stack">${kinds.map(kind => `<button class="hw-button" type="button" data-variant="primary" data-size="md" aria-haspopup="dialog" data-hw-dialog-open="vanilla-${kind}">${text.open[kind]}</button>
      <dialog class="hw-dialog${kind === 'drawer' ? ' hw-drawer' : ''}" id="vanilla-${kind}" ${kind === 'drawer' ? 'data-side="end"' : ''} aria-labelledby="vanilla-${kind}-title">
        <header class="hw-dialog-header"><h2 id="vanilla-${kind}-title">${text.title[kind]}</h2>${close}</header>
        <div class="hw-dialog-body"><div class="hw-stack">
          <label class="hw-choice"><input class="hw-checkbox" type="checkbox" data-keep><span>${text.keep}</span></label><p>${text.note}</p>
          <label class="hw-field"><span class="hw-label">${text.name}</span><input class="hw-input"></label>
          <div class="hw-menu" data-hw="menu"><button type="button" class="hw-button" data-variant="secondary" data-size="md" data-hw-trigger>${text.actions}</button><div class="hw-menu-panel" data-hw-panel aria-label="${text.actions}" hidden>${text.items.map(({ value, label }) => `<button type="button" role="menuitem" data-hw-value="${value}">${label}</button>`).join('')}</div></div>
          <span class="hw-tooltip-wrap" data-hw="tooltip"><button type="button" class="hw-button" data-variant="secondary" data-size="md" data-hw-tooltip-trigger>${text.help}</button><span class="hw-tooltip" role="tooltip" hidden>${text.hint}</span></span>
          <div class="hw-field hw-search-field" data-hw="search-field" data-hw-clear-label="${text.clear}"><label class="hw-label" for="vanilla-${kind}-search">${text.search}</label><div class="hw-search-control"><input class="hw-input" id="vanilla-${kind}-search" type="search" data-hw-search-input><button type="button" data-hw-search-clear hidden></button></div></div>
          ${button(text.more, `popovertarget="vanilla-${kind}-more"`)}<div popover id="vanilla-${kind}-more">${text.details}</div>
          <input type="file" aria-label="${text.file}"><a href="#rules">${text.rules}</a><p data-wide style="${wideStyle}">${text.wide}</p>
          ${button(text.ask, `data-hw-dialog-open="vanilla-${kind}-sure"`)}
          <dialog class="hw-dialog" id="vanilla-${kind}-sure" data-hw="dialog" aria-labelledby="vanilla-${kind}-sure-title"><header class="hw-dialog-header"><h2 id="vanilla-${kind}-sure-title">${text.sure}</h2>${close}</header><footer class="hw-dialog-footer">${button(text.yes, 'data-hw-dialog-close')}</footer></dialog>
          <form method="dialog"><button class="hw-button" data-variant="primary" data-size="md" value="saved">${text.save}</button></form>${button(text.leave, 'data-leave')}
        </div></div>
      </dialog>`).join('')}<output></output><div style="block-size: 200vh"></div></div>`);
    const output = root.querySelector('output')!, note = (word: string) => { output.textContent = `${output.textContent} ${word}`.trim(); };
    const ends = kinds.map(kind => {
      const dialog = root.querySelector<HTMLDialogElement>(`#vanilla-${kind}`)!;
      const controller = (kind === 'dialog' ? createDialog : createDrawer)(dialog, {
        onCloseRequest: request => { note(`request:${request.reason}`); if (dialog.querySelector<HTMLInputElement>('[data-keep]')!.checked) request.preventDefault(); },
        onOpenChange: open => note(`open:${open}`), onOpenChangeComplete: open => note(`complete:${open}`),
      });
      dialog.querySelector('[data-leave]')!.addEventListener('click', () => { controller.destroy(); dialog.remove(); });
      return () => controller.destroy();
    });
    const end = enhance(root);
    return () => { for (const stop of ends) stop(); end(); };
  },
  react(root, context) {
    const text = texts(context);
    function One({ kind, note }: { kind: Kind; note: (word: string) => void }) {
      const keep = useRef<HTMLInputElement>(null), [gone, setGone] = useState(false), more = `react-${kind}-more`;
      if (gone) return null;
      return h((kind === 'dialog' ? Dialog : Drawer) as typeof Dialog, {
        title: text.title[kind], closeLabel: text.close, trigger: h(Button, null, text.open[kind]),
        onCloseRequest: (request: CloseRequest) => { note(`request:${request.reason}`); if (keep.current!.checked) request.preventDefault(); },
        onOpenChange: (open: boolean) => note(`open:${open}`), onOpenChangeComplete: (open: boolean) => note(`complete:${open}`),
      }, h('div', { className: 'hw-stack' },
        h('label', { className: 'hw-choice' }, h('input', { className: 'hw-checkbox', type: 'checkbox', ref: keep }), h('span', null, text.keep)), h('p', null, text.note),
        h('label', { className: 'hw-field' }, h('span', { className: 'hw-label' }, text.name), h('input', { className: 'hw-input' })),
        h(Menu, { label: text.actions, items: text.items, trigger: h(Button, { variant: 'secondary' }, text.actions) }),
        h(Tooltip, { content: text.hint, children: h(Button, { variant: 'secondary' }, text.help) }),
        h(SearchField, { label: text.search, clearLabel: text.clear }),
        h(Button, { variant: 'secondary', popoverTarget: more }, text.more), h('div', { popover: 'auto', id: more }, text.details),
        h('input', { type: 'file', 'aria-label': text.file }), h('a', { href: '#rules' }, text.rules), h('p', { 'data-wide': '', style: wide }, text.wide),
        h(Dialog, { title: text.sure, closeLabel: text.close, trigger: h(Button, { variant: 'secondary' }, text.ask), footer: ({ close }) => h(Button, { variant: 'secondary', onClick: () => close() }, text.yes) }),
        h('form', { method: 'dialog' }, h(Button, { type: 'submit', value: 'saved' }, text.save)), h(Button, { variant: 'secondary', onClick: () => setGone(true) }, text.leave)));
    }
    function App() {
      const [log, setLog] = useState(''), note = (word: string) => setLog(before => `${before} ${word}`.trim());
      return h('div', { className: 'hw-stack' }, kinds.map(kind => h(One, { key: kind, kind, note })), h('output', null, log), h('div', { style: { blockSize: '200vh' } }));
    }
    return mountReact(root, h(App));
  },
  vue(root, context) {
    const text = texts(context), log = ref(''), note = (word: string) => { log.value = `${log.value} ${word}`.trim(); }, secondary = { variant: 'secondary' } as const;
    const One = {
      props: { kind: { type: String, required: true } },
      setup(props: { kind: string }) {
        const kind = props.kind as Kind, keep = ref<HTMLInputElement>(), gone = ref(false), more = `vue-${kind}-more`;
        return () => gone.value ? null : vh((kind === 'dialog' ? vue.Dialog : vue.Drawer) as typeof vue.Dialog, {
          title: text.title[kind], closeLabel: text.close,
          onCloseRequest: (request: vue.CloseRequest) => { note(`request:${request.reason}`); if (keep.value!.checked) request.preventDefault(); },
          'onUpdate:open': (open: boolean) => note(`open:${open}`), onOpenChangeComplete: (open: boolean) => note(`complete:${open}`),
        }, {
          trigger: ({ attrs }: { attrs: Record<string, unknown> }) => vh(vue.Button, attrs, () => text.open[kind]),
          default: () => vh('div', { class: 'hw-stack' }, [
            vh('label', { class: 'hw-choice' }, [vh('input', { class: 'hw-checkbox', type: 'checkbox', ref: keep }), vh('span', text.keep)]), vh('p', text.note),
            vh('label', { class: 'hw-field' }, [vh('span', { class: 'hw-label' }, text.name), vh('input', { class: 'hw-input' })]),
            vh(vue.Menu, { label: text.actions, triggerLabel: text.actions, items: text.items }),
            vh(vue.Tooltip, { content: text.hint }, () => vh(vue.Button, secondary, () => text.help)),
            vh(vue.SearchField, { label: text.search, clearLabel: text.clear }),
            vh(vue.Button, { ...secondary, popovertarget: more }, () => text.more), vh('div', { popover: 'auto', id: more }, text.details),
            vh('input', { type: 'file', 'aria-label': text.file }), vh('a', { href: '#rules' }, text.rules), vh('p', { 'data-wide': '', style: wide }, text.wide),
            vh(vue.Dialog, { title: text.sure, closeLabel: text.close }, {
              trigger: ({ attrs }: { attrs: Record<string, unknown> }) => vh(vue.Button, { ...secondary, ...attrs }, () => text.ask), footer: ({ close }: { close: () => void }) => vh(vue.Button, { ...secondary, onClick: close }, () => text.yes),
            }),
            vh('form', { method: 'dialog' }, [vh(vue.Button, { type: 'submit', value: 'saved' }, () => text.save)]), vh(vue.Button, { ...secondary, onClick: () => { gone.value = true; } }, () => text.leave),
          ]),
        });
      },
    };
    return mountVue(root, { render: () => vh('div', { class: 'hw-stack' }, [...kinds.map(kind => vh(One, { key: kind, kind })), vh('output', log.value), vh('div', { style: { blockSize: '200vh' } })]) });
  },
  angular(root, context) {
    @Component({
      selector: 'fixture-dialog-closing',
      standalone: true,
      imports: [NgTemplateOutlet, HwButtonDirective, HwDialogComponent, HwDrawerComponent, HwMenuComponent, HwSearchFieldComponent, HwTooltipComponent, HwTooltipTriggerDirective],
      template: `<div class="hw-stack">
        @for (row of rows; track row.kind) {
          @if (!row.gone()) {
            @if (row.kind === 'dialog') {
              <button hwButton type="button" aria-haspopup="dialog" (click)="dialog.show()">{{ text.open.dialog }}</button>
              <hw-dialog #dialog [title]="text.title.dialog" [closeLabel]="text.close" (closeRequest)="ask($event, row)" (openChange)="note('open:' + $event)" (openChangeCompleted)="note('complete:' + $event)"><ng-container [ngTemplateOutlet]="content" [ngTemplateOutletContext]="{ $implicit: row }" /></hw-dialog>
            } @else {
              <button hwButton type="button" aria-haspopup="dialog" (click)="drawer.show()">{{ text.open.drawer }}</button>
              <hw-drawer #drawer [title]="text.title.drawer" [closeLabel]="text.close" (closeRequest)="ask($event, row)" (openChange)="note('open:' + $event)" (openChangeCompleted)="note('complete:' + $event)"><ng-container [ngTemplateOutlet]="content" [ngTemplateOutletContext]="{ $implicit: row }" /></hw-drawer>
            }
          }
        }
        <ng-template #content let-row><div class="hw-stack">
          <label class="hw-choice"><input class="hw-checkbox" type="checkbox" (change)="row.keep = $any($event.target).checked"><span>{{ text.keep }}</span></label><p>{{ text.note }}</p>
          <label class="hw-field"><span class="hw-label">{{ text.name }}</span><input class="hw-input"></label>
          <hw-menu [label]="text.actions" [triggerLabel]="text.actions" [items]="text.items" />
          <hw-tooltip [content]="text.hint"><button hwTooltipTrigger hwButton type="button" variant="secondary">{{ text.help }}</button></hw-tooltip>
          <hw-search-field [label]="text.search" [clearLabel]="text.clear" />
          <button hwButton type="button" variant="secondary" [attr.popovertarget]="'angular-' + row.kind + '-more'">{{ text.more }}</button><div popover [id]="'angular-' + row.kind + '-more'">{{ text.details }}</div>
          <input type="file" [attr.aria-label]="text.file"><a href="#rules">{{ text.rules }}</a><p data-wide style="${wideStyle}">{{ text.wide }}</p>
          <button hwButton type="button" variant="secondary" (click)="sure.show()">{{ text.ask }}</button>
          <hw-dialog #sure [title]="text.sure" [closeLabel]="text.close"><ng-container hwDialogFooter><button hwButton type="button" variant="secondary" (click)="sure.close()">{{ text.yes }}</button></ng-container></hw-dialog>
          <form method="dialog"><button hwButton type="submit" value="saved">{{ text.save }}</button></form><button hwButton type="button" variant="secondary" (click)="row.gone.set(true)">{{ text.leave }}</button>
        </div></ng-template>
        <output>{{ log() }}</output><div style="block-size: 200vh"></div>
      </div>`,
    })
    class FixtureDialogClosing {
      readonly text = texts(context);
      readonly log = signal('');
      readonly rows = kinds.map(kind => ({ kind, keep: false, gone: signal(false) }));
      note(word: string) { this.log.update(before => `${before} ${word}`.trim()); }
      ask(request: CloseRequest, row: { keep: boolean }) { this.note(`request:${request.reason}`); if (row.keep) request.preventDefault(); }
    }
    return mountAngular(root, FixtureDialogClosing);
  },
};

export default fixture;
