// density: controls and a table in the density of the page, and the same controls in parts of the page that have a density
// of their own. The page takes it from the address (?density=auto).
import { Component } from '@angular/core';
import { HwButtonDirective, HwSelectComponent, HwSwitchComponent, HwTableComponent, HwTextareaComponent, HwTextFieldComponent } from '@hawiyah/angular';
import { Button, Select, Switch, Table, Textarea, TextField } from '@hawiyah/react';
import { Button as VueButton, Select as VueSelect, Switch as VueSwitch, Table as VueTable, Textarea as VueTextarea, TextField as VueTextField } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

const sizes = ['sm', 'md', 'lg'] as const;
/** The parts with a density of their own. */
const inner = ['compact', 'comfortable', 'mobile'] as const;
const texts = (t: FixtureContext['t']) => ({
  name: t('Full name', 'الاسم الكامل'), note: t('Note', 'ملاحظة'), city: t('City', 'المدينة'), save: t('Save', 'حفظ'), messages: t('Text messages', 'الرسائل النصية'),
  cities: [{ value: 'riyadh', label: t('Riyadh', 'الرياض') }, { value: 'jeddah', label: t('Jeddah', 'جدة') }],
  caption: t('Requests', 'الطلبات'), empty: t('No requests', 'لا توجد طلبات'),
  columns: [{ key: 'number', label: t('Number', 'الرقم') }, { key: 'service', label: t('Service', 'الخدمة') }],
  rows: [{ number: 'REQ-1', service: t('Shop licence', 'رخصة محل') }, { number: 'REQ-2', service: t('Work permit', 'رخصة عمل') }],
});

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const text = texts(t);
    const part = (name: string, density = '') => {
      const id = (control: string) => `vanilla-${name}-${control}`, label = (control: string, value: string) => `<label class="hw-label" for="${id(control)}">${value}</label>`;
      return `<div data-part="${name}"${density && ` data-hw-density="${density}"`}>
        ${sizes.map((size) => `<div class="hw-field">${label(size, text.name)}<input class="hw-input" id="${id(size)}" data-size="${size}"></div>`).join('')}
        <div class="hw-field">${label('note', text.note)}<textarea class="hw-textarea" id="${id('note')}" data-size="sm"></textarea></div>
        <div class="hw-field">${label('city', text.city)}<select class="hw-select" id="${id('city')}" data-size="sm">${text.cities.map(({ value, label: city }) => `<option value="${value}">${city}</option>`).join('')}</select></div>
        <div class="hw-field"><label class="hw-choice" for="${id('messages')}"><input class="hw-switch" type="checkbox" role="switch" id="${id('messages')}">${text.messages}</label></div>
        ${sizes.map((size) => `<button class="hw-button" type="button" data-variant="primary" data-size="${size}">${text.save}</button>`).join('')}
        <div class="hw-table-wrap" tabindex="0" role="region" aria-labelledby="${id('requests')}"><table class="hw-table"><caption id="${id('requests')}">${text.caption}</caption><thead><tr>${text.columns.map((column) => `<th scope="col">${column.label}</th>`).join('')}</tr></thead><tbody>${text.rows.map((row) => `<tr><td>${row.number}</td><td>${row.service}</td></tr>`).join('')}</tbody></table></div>
      </div>`;
    };
    html(root, part('page') + inner.map((density) => part(density, density)).join(''));
    return () => root.replaceChildren();
  },
  react(root, { t }) {
    const text = texts(t);
    const part = (name: string, density?: string) => h('div', { key: name, 'data-part': name, 'data-hw-density': density },
      sizes.map((size) => h(TextField, { key: size, label: text.name, size })), h(Textarea, { label: text.note, size: 'sm' }), h(Select, { label: text.city, options: text.cities, size: 'sm' }),
      h(Switch, { label: text.messages }), sizes.map((size) => h(Button, { key: size, size }, text.save)), h(Table<Record<string, unknown>>, { caption: text.caption, emptyMessage: text.empty, columns: text.columns, rows: text.rows }));
    return mountReact(root, [part('page'), ...inner.map((density) => part(density, density))]);
  },
  vue(root, { t }) {
    const text = texts(t);
    const part = (name: string, density?: string) => vh('div', { key: name, 'data-part': name, 'data-hw-density': density }, [
      ...sizes.map((size) => vh(VueTextField, { label: text.name, size })), vh(VueTextarea, { label: text.note, size: 'sm' }), vh(VueSelect, { label: text.city, options: text.cities, size: 'sm' }),
      vh(VueSwitch, { label: text.messages }), ...sizes.map((size) => vh(VueButton, { size }, () => text.save)), vh(VueTable, { caption: text.caption, emptyMessage: text.empty, columns: text.columns, rows: text.rows }),
    ]);
    return mountVue(root, { render: () => [part('page'), ...inner.map((density) => part(density, density))] });
  },
  angular(root, { t }) {
    @Component({
      selector: 'fixture-density',
      standalone: true,
      imports: [HwButtonDirective, HwSelectComponent, HwSwitchComponent, HwTableComponent, HwTextareaComponent, HwTextFieldComponent],
      template: `@for (part of parts; track part.name) {<div [attr.data-part]="part.name" [attr.data-hw-density]="part.density">
        @for (size of sizes; track size) {<hw-text-field [label]="text.name" [size]="size" />}
        <hw-textarea [label]="text.note" size="sm" /><hw-select [label]="text.city" [options]="text.cities" size="sm" /><hw-switch [label]="text.messages" />
        @for (size of sizes; track size) {<button hwButton type="button" [size]="size">{{ text.save }}</button>}
        <hw-table [caption]="text.caption" [emptyMessage]="text.empty" [columns]="text.columns" [rows]="text.rows" />
      </div>}`,
    })
    class FixtureDensity {
      text = texts(t);
      sizes = sizes;
      parts = [{ name: 'page', density: null }, ...inner.map((density) => ({ name: density, density }))];
    }
    return mountAngular(root, FixtureDensity);
  },
};

export default fixture;
