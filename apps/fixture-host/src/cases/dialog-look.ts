// dialog-look: every size, place and look of Dialog and Drawer, each behind a button with the name of the look. The body can
// grow by a line, and a long one scrolls between the title and the buttons.
import { Component, signal } from '@angular/core';
import { HwButtonDirective, HwDialogComponent, HwDrawerComponent } from '@hawiyah/angular';
import { Button, Dialog, Drawer } from '@hawiyah/react';
import { enhance } from '@hawiyah/vanilla';
import { Button as VueButton, Dialog as VueDialog, Drawer as VueDrawer } from '@hawiyah/vue';
import { useState } from 'react';
import { h as vh, ref } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

interface Look {
  size?: 'sm' | 'lg' | 'full'; tone?: 'success' | 'danger'; icon?: false;
  variant?: 'notification'; placement?: 'top';
  side?: 'start' | 'end' | 'bottom'; surface?: 'muted';
  narrowLayout?: 'sheet' | 'full';
}
/** The names that begin with "drawer" are drawers, and a "long" one is taller than the window. */
const looks: Record<string, Look> = {
  'plain': {}, 'small': { size: 'sm' }, 'large': { size: 'lg' }, 'whole': { size: 'full' }, 'top': { placement: 'top' }, 'long': {}, 'long top': { placement: 'top' },
  'sheet': { narrowLayout: 'sheet' }, 'long sheet': { narrowLayout: 'sheet' }, 'narrow whole': { narrowLayout: 'full' },
  'danger': { tone: 'danger' }, 'notice': { variant: 'notification', tone: 'success' }, 'long notice': { variant: 'notification', tone: 'success' }, 'notice without icon': { variant: 'notification', tone: 'success', icon: false },
  'drawer': { side: 'end' }, 'drawer start': { side: 'start' }, 'drawer bottom': { side: 'bottom' }, 'drawer small': { side: 'end', size: 'sm' }, 'drawer large': { side: 'end', size: 'lg' }, 'drawer whole': { side: 'end', size: 'full' },
  'drawer long': { side: 'end' }, 'drawer sheet': { side: 'end', narrowLayout: 'sheet' }, 'drawer narrow whole': { side: 'end', narrowLayout: 'full' }, 'drawer muted': { side: 'end', surface: 'muted' },
};
const names = Object.keys(looks);
const isDrawer = (name: string) => name.startsWith('drawer');
const isLong = (name: string) => name.includes('long');
const texts = ({ t }: FixtureContext) => ({
  title: t('Request details', 'تفاصيل الطلب'), body: t('Check the details before you send the request.', 'راجع البيانات قبل إرسال الطلب.'), line: t('One line of the request.', 'سطر من الطلب.'),
  more: t('Add a line', 'إضافة سطر'), cancel: t('Cancel', 'إلغاء'), send: t('Send', 'إرسال'), close: t('Close', 'إغلاق'),
});
const start = (name: string) => (isLong(name) ? 40 : 0);
const icons: Record<string, string> = { success: 'checkmark-circle-02', danger: 'cancel-circle' };

const fixture: FixtureCase = {
  vanilla(root, context) {
    const text = texts(context);
    html(root, `<div class="fixture-row">${names.map((name, index) => {
      const { size, tone, variant, placement, side, surface, narrowLayout, icon } = looks[name]!, id = `look-${index}`;
      const attributes = Object.entries({ size, tone, variant, placement, side, surface, 'narrow-layout': narrowLayout }).flatMap(([key, value]) => (value ? [`data-${key}="${value}"`] : [])).join(' ');
      const glyph = tone && icon !== false ? `<span class="hw-icon-background hw-dialog-icon" data-variant="featured" data-size="lg" data-tone="${tone}" aria-hidden="true"><span class="hw-icon" data-icon="${icons[tone]}"></span></span>` : '';
      return `<button class="hw-button" type="button" data-hw-dialog-open="${id}">${name}</button>
        <dialog class="hw-dialog${isDrawer(name) ? ' hw-drawer' : ''}" id="${id}" data-hw="${isDrawer(name) ? 'drawer' : 'dialog'}" ${attributes} aria-labelledby="${id}-title">
          <header class="hw-dialog-header"${icon === false ? ' data-icon="none"' : ''}>${side === 'bottom' || narrowLayout === 'sheet' ? '<span class="hw-drawer-handle" aria-hidden="true"></span>' : ''}${glyph}<h2 id="${id}-title">${text.title}</h2>
            <button class="hw-button" type="button" data-variant="ghost" data-size="md" aria-label="${text.close}" data-hw-dialog-close><span class="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true"></span></button></header>
          <div class="hw-dialog-body"><p>${text.body}</p>${`<p>${text.line}</p>`.repeat(start(name))}</div>
          <footer class="hw-dialog-footer"><button class="hw-button" type="button" data-variant="secondary" data-more>${text.more}</button><button class="hw-button" type="button" data-variant="primary" data-hw-dialog-close>${text.send}</button></footer>
        </dialog>`;
    }).join('')}</div>`);
    root.addEventListener('click', ({ target }) => {
      const button = (target as Element).closest('[data-more]');
      button?.closest('dialog')!.querySelector('.hw-dialog-body')!.insertAdjacentHTML('beforeend', `<p>${text.line}</p>`);
    });
    return enhance(root);
  },
  react(root, context) {
    const text = texts(context);
    function One({ name }: { name: string }) {
      const [lines, setLines] = useState(() => start(name)); const { side, surface, placement, variant, narrowLayout, ...look } = looks[name]!;
      const common = {
        ...look, title: text.title, closeLabel: text.close, trigger: h(Button, null, name),
        footer: ({ close }: { close: () => void }) => [h(Button, { key: 'more', variant: 'secondary', onClick: () => setLines(count => count + 1) }, text.more), h(Button, { key: 'send', variant: 'primary', onClick: close }, text.send)],
      };
      const body = [h('p', { key: 'body' }, text.body), ...Array.from({ length: lines }, (_, index) => h('p', { key: index }, text.line))];
      return isDrawer(name) ? h(Drawer, { ...common, side, surface, narrowLayout }, body) : h(Dialog, { ...common, placement, variant, narrowLayout }, body);
    }
    return mountReact(root, h('div', { className: 'fixture-row' }, names.map(name => h(One, { key: name, name }))));
  },
  vue(root, context) {
    const text = texts(context);
    const One = {
      props: { name: { type: String, required: true } },
      setup(props: { name: string }) {
        const { name } = props, lines = ref(start(name));
        return () => vh((isDrawer(name) ? VueDrawer : VueDialog) as typeof VueDialog, { ...looks[name] as object, title: text.title, closeLabel: text.close }, {
          trigger: ({ attrs }: { attrs: Record<string, unknown> }) => vh(VueButton, attrs, () => name),
          default: () => [vh('p', text.body), ...Array.from({ length: lines.value }, () => vh('p', text.line))],
          footer: ({ close }: { close: () => void }) => [vh(VueButton, { variant: 'secondary', onClick: () => { lines.value += 1; } }, () => text.more), vh(VueButton, { variant: 'primary', onClick: close }, () => text.send)],
        });
      },
    };
    return mountVue(root, { render: () => vh('div', { class: 'fixture-row' }, names.map(name => vh(One, { key: name, name }))) });
  },
  angular(root, context) {
    const text = texts(context);
    @Component({
      selector: 'fixture-dialog-look',
      standalone: true,
      imports: [HwButtonDirective, HwDialogComponent, HwDrawerComponent],
      template: `<div class="fixture-row">@for (row of rows; track row.name) {
        <button #opener hwButton type="button" (click)="row.open.set(true)">{{ row.name }}</button>
        @if (row.drawer) {
          <hw-drawer #drawer [title]="text.title" [closeLabel]="text.close" [open]="row.open()" (openChange)="row.open.set($event)" [side]="row.look.side!" [size]="row.look.size" [surface]="row.look.surface" [narrowLayout]="row.look.narrowLayout">
            <p>{{ text.body }}</p>@for (line of row.lines(); track $index) {<p>{{ text.line }}</p>}
            <ng-container hwDrawerFooter><button hwButton type="button" variant="secondary" (click)="add(row)">{{ text.more }}</button><button hwButton type="button" variant="primary" (click)="drawer.close()">{{ text.send }}</button></ng-container>
          </hw-drawer>
        } @else {
          <hw-dialog #dialog [title]="text.title" [closeLabel]="text.close" [open]="row.open()" (openChange)="row.open.set($event)" [size]="row.look.size" [tone]="row.look.tone" [icon]="row.look.icon" [variant]="row.look.variant" [placement]="row.look.placement" [narrowLayout]="row.look.narrowLayout">
            <p>{{ text.body }}</p>@for (line of row.lines(); track $index) {<p>{{ text.line }}</p>}
            <ng-container hwDialogFooter><button hwButton type="button" variant="secondary" (click)="add(row)">{{ text.more }}</button><button hwButton type="button" variant="primary" (click)="dialog.close()">{{ text.send }}</button></ng-container>
          </hw-dialog>
        }
      }</div>`,
    })
    class FixtureDialogLook {
      readonly text = text;
      readonly rows = names.map(name => ({ name, drawer: isDrawer(name), look: looks[name]!, open: signal(false), lines: signal(Array.from({ length: start(name) }, () => 0)) }));
      add(row: FixtureDialogLook['rows'][number]) { row.lines.update(lines => [...lines, 0]); }
    }
    return mountAngular(root, FixtureDialogLook);
  },
};

export default fixture;
