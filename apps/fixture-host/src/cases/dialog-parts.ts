// dialog-parts: a dialog that the application puts together from the parts, because its form stands around the body and the
// footer. The fields scroll between the title and the buttons, the last button sends the form, and so does Enter in a field.
// What was sent is written below the button that opens the dialog.
import { Component, signal } from '@angular/core';
import { HwButtonDirective, HwDialogBodyDirective, HwDialogCloseComponent, HwDialogDescriptionDirective, HwDialogFooterDirective, HwDialogHeaderComponent, HwDialogRootDirective, HwDialogTitleDirective, HwDialogTriggerDirective } from '@hawiyah/angular';
import { Button, DialogBody, DialogClose, DialogDescription, DialogFooter, DialogHeader, DialogRoot, DialogTitle } from '@hawiyah/react';
import { createDialog } from '@hawiyah/vanilla';
import * as vue from '@hawiyah/vue';
import { useState, type SubmitEvent as ReactSubmitEvent } from 'react';
import { h as vh, ref } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

const texts = ({ t }: FixtureContext) => ({
  open: t('Change the address', 'تغيير العنوان'),
  title: t('Delivery address', 'عنوان التسليم'),
  note: t('The card is sent to this address.', 'تُرسل البطاقة إلى هذا العنوان.'),
  close: t('Close', 'إغلاق'),
  cancel: t('Cancel', 'إلغاء'),
  save: t('Save the address', 'حفظ العنوان'),
  fields: [
    { name: 'name', label: t('Name of the recipient', 'اسم المستلم'), required: true },
    { name: 'mobile', label: t('Mobile number', 'رقم الجوال'), required: false },
    { name: 'city', label: t('City', 'المدينة'), required: false },
    { name: 'district', label: t('District', 'الحي'), required: false },
    { name: 'street', label: t('Street', 'الشارع'), required: false },
    { name: 'building', label: t('Building number', 'رقم المبنى'), required: false },
    { name: 'postcode', label: t('Postal code', 'الرمز البريدي'), required: false },
    { name: 'unit', label: t('Unit number', 'رقم الوحدة'), required: false },
  ],
});
const sent = (form: HTMLFormElement) => [...new FormData(form).values()].filter(Boolean).join(', ');

const fixture: FixtureCase = {
  vanilla(root, context) {
    const text = texts(context);
    html(root, `<div class="hw-stack">
      <button class="hw-button" type="button" data-variant="primary" data-size="md" aria-haspopup="dialog" data-hw-dialog-open="vanilla-address">${text.open}</button>
      <dialog class="hw-dialog" id="vanilla-address" aria-labelledby="vanilla-address-title" aria-describedby="vanilla-address-note">
        <header class="hw-dialog-header"><h2 id="vanilla-address-title">${text.title}</h2><button class="hw-button" type="button" data-variant="ghost" data-size="md" aria-label="${text.close}" data-hw-dialog-close><span class="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true"></span></button></header>
        <form>
          <div class="hw-dialog-body"><p id="vanilla-address-note">${text.note}</p>${text.fields.map(({ name, label, required }) => `<label class="hw-field"><span class="hw-label">${label}</span><input class="hw-input" name="${name}"${required ? ' required' : ''}></label>`).join('')}</div>
          <footer class="hw-dialog-footer"><button class="hw-button" type="button" data-variant="secondary" data-size="md" data-hw-dialog-close>${text.cancel}</button><button class="hw-button" type="submit" data-variant="primary" data-size="md">${text.save}</button></footer>
        </form>
      </dialog>
      <output></output>
    </div>`);
    const dialog = createDialog(root.querySelector('dialog')!), form = root.querySelector('form')!;
    form.addEventListener('submit', event => { event.preventDefault(); root.querySelector('output')!.textContent = sent(form); dialog.close(); });
    return () => dialog.destroy();
  },
  react(root, context) {
    const text = texts(context);
    function App() {
      const [open, setOpen] = useState(false), [result, setResult] = useState('');
      const save = (event: ReactSubmitEvent<HTMLFormElement>) => { event.preventDefault(); setResult(sent(event.currentTarget)); setOpen(false); };
      return h('div', { className: 'hw-stack' },
        h(DialogRoot, { open, onOpenChange: setOpen, trigger: h(Button, null, text.open) },
          h(DialogHeader, null, h(DialogTitle, null, text.title), h(DialogClose, { label: text.close })),
          h('form', { onSubmit: save },
            h(DialogBody, null, h(DialogDescription, null, text.note), text.fields.map(({ name, label, required }) => h('label', { key: name, className: 'hw-field' }, h('span', { className: 'hw-label' }, label), h('input', { className: 'hw-input', name, required })))),
            h(DialogFooter, null, h(DialogClose, null, text.cancel), h(Button, { type: 'submit' }, text.save)))),
        h('output', null, result));
    }
    return mountReact(root, h(App));
  },
  vue(root, context) {
    const text = texts(context), open = ref(false), result = ref('');
    const save = (event: Event) => { event.preventDefault(); result.value = sent(event.currentTarget as HTMLFormElement); open.value = false; };
    return mountVue(root, {
      render: () => vh('div', { class: 'hw-stack' }, [
        vh(vue.DialogRoot, { open: open.value, 'onUpdate:open': (next: boolean) => { open.value = next; } }, {
          trigger: ({ attrs }: { attrs: Record<string, unknown> }) => vh(vue.Button, attrs, () => text.open),
          default: () => [
            vh(vue.DialogHeader, () => [vh(vue.DialogTitle, () => text.title), vh(vue.DialogClose, { label: text.close })]),
            vh('form', { onSubmit: save }, [
              vh(vue.DialogBody, () => [vh(vue.DialogDescription, () => text.note), ...text.fields.map(({ name, label, required }) => vh('label', { key: name, class: 'hw-field' }, [vh('span', { class: 'hw-label' }, label), vh('input', { class: 'hw-input', name, required })]))]),
              vh(vue.DialogFooter, () => [vh(vue.DialogClose, () => text.cancel), vh(vue.Button, { type: 'submit' }, () => text.save)]),
            ]),
          ],
        }),
        vh('output', result.value),
      ]),
    });
  },
  angular(root, context) {
    @Component({
      selector: 'fixture-dialog-parts',
      standalone: true,
      imports: [HwButtonDirective, HwDialogBodyDirective, HwDialogCloseComponent, HwDialogDescriptionDirective, HwDialogFooterDirective, HwDialogHeaderComponent, HwDialogRootDirective, HwDialogTitleDirective, HwDialogTriggerDirective],
      template: `<div class="hw-stack">
        <button hwButton type="button" [hwDialogTrigger]="address">{{ text.open }}</button>
        <dialog #address="hwDialogRoot" hwDialogRoot>
          <header hwDialogHeader><h2 hwDialogTitle>{{ text.title }}</h2><button hwDialogClose [label]="text.close"></button></header>
          <form (submit)="save($event, address)">
            <div hwDialogBody><p hwDialogDescription>{{ text.note }}</p>@for (field of text.fields; track field.name) {<label class="hw-field"><span class="hw-label">{{ field.label }}</span><input class="hw-input" [name]="field.name" [required]="field.required"></label>}</div>
            <footer hwDialogFooter><button hwDialogClose>{{ text.cancel }}</button><button hwButton type="submit">{{ text.save }}</button></footer>
          </form>
        </dialog>
        <output>{{ result() }}</output>
      </div>`,
    })
    class FixtureDialogParts {
      readonly text = texts(context);
      readonly result = signal('');
      save(event: Event, dialog: { close(): void }) { event.preventDefault(); this.result.set(sent(event.target as HTMLFormElement)); dialog.close(); }
    }
    return mountAngular(root, FixtureDialogParts);
  },
};

export default fixture;
