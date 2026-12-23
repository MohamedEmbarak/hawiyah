// What a row of tabs can have besides its labels, one row each: tabs in the center, at the end and over the whole width; two
// actions beside a row with a count and an unavailable tab; months that scroll, with the ninth chosen; and a column with an
// action under it. `data-row` names them.
import { Component } from '@angular/core';
import { HwBadgeComponent, HwButtonDirective, HwTabComponent, HwTabLabelDirective, HwTabsComponent } from '@hawiyah/angular';
import { Badge, Button, Tabs, type TabsProps } from '@hawiyah/react';
import { createTabs } from '@hawiyah/vanilla';
import { Badge as VueBadge, Button as VueButton, Tabs as VueTabs } from '@hawiyah/vue';
import { Fragment } from 'react';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

interface Item { value: string; label: string; content: string; count?: number; disabled?: boolean }
interface Row { id: string; label: string; items: Item[]; value?: string; align?: 'center' | 'end' | 'fill'; overflow?: 'scroll'; orientation?: 'vertical'; actions?: string[] }
const content = (t: FixtureContext['t']) => {
  const item = (value: string, label: string): Item => ({ value, label, content: t(`Section: ${label}.`, `القسم: ${label}.`) });
  const summary = item('summary', t('Summary', 'الملخص')), documents = item('documents', t('Documents', 'المستندات')), fees = item('fees', t('Fees', 'الرسوم')), history = item('history', t('History', 'السجل'));
  const months = t('January February March April May June July August September October November December', 'يناير فبراير مارس أبريل مايو يونيو يوليو أغسطس سبتمبر أكتوبر نوفمبر ديسمبر').split(' ');
  const rows: Row[] = [
    { id: 'center', label: t('In the center', 'في الوسط'), align: 'center', items: [summary, documents, fees] },
    { id: 'end', label: t('At the end', 'في النهاية'), align: 'end', items: [summary, documents, fees] },
    { id: 'fill', label: t('Whole width', 'كامل العرض'), align: 'fill', items: [summary, documents, item('owner', t('Establishment', 'المنشأة')), fees] },
    { id: 'actions', label: t('Request', 'الطلب'), actions: [t('Add document', 'إضافة مستند'), t('Print', 'طباعة')], items: [summary, { ...documents, count: 3 }, { ...fees, disabled: true }, history] },
    { id: 'months', label: t('Months', 'الأشهر'), overflow: 'scroll', value: 'm9', items: months.map((month, index) => item(`m${index + 1}`, month)) },
    { id: 'column', label: t('Settings', 'الإعدادات'), orientation: 'vertical', actions: [t('Add section', 'إضافة قسم')], items: [summary, documents, fees] },
  ];
  return { rows, overflowLabel: t('More sections', 'أقسام أخرى'), unit: t('new', 'جديدة') };
};

export default {
  vanilla(root, { t }) {
    const { rows, overflowLabel, unit } = content(t);
    html(root, rows.map(({ id, label, items, align, overflow, orientation, actions }) => {
      const panel = (item: Item) => `vanilla-${id}-${item.value}`;
      const attributes = Object.entries({ 'data-align': align, 'data-hw-overflow': overflow, 'data-orientation': orientation }).flatMap(([name, value]) => value ? [` ${name}="${value}"`] : []).join('');
      return `<div data-row="${id}"><div class="hw-tabs" data-hw="tabs"${attributes}>
        <div class="hw-tab-list" role="tablist" aria-label="${label}" aria-orientation="${orientation ?? 'horizontal'}">${items.map((item) => `<button type="button" class="hw-tab" role="tab" data-hw-value="${item.value}" aria-controls="${panel(item)}"${item.disabled ? ' disabled' : ''}>${item.label}${item.count ? ` <span class="hw-badge" data-tone="neutral">${item.count}<span class="hw-sr-only"> ${unit}</span></span>` : ''}</button>`).join('')}</div>
        ${actions ? `<div class="hw-tab-actions">${actions.map((action) => `<button type="button" class="hw-button" data-variant="ghost" data-size="sm">${action}</button>`).join('')}</div>` : ''}
        ${items.map((item) => `<section class="hw-tab-panel" role="tabpanel" id="${panel(item)}"><p>${item.content}</p></section>`).join('')}
      </div></div>`;
    }).join(''));
    const controllers = rows.map(({ id, value }) => createTabs(root.querySelector<HTMLElement>(`[data-row="${id}"] > .hw-tabs`)!, { value, overflowLabel }));
    return () => controllers.forEach((controller) => controller.destroy());
  },
  react(root, { t }) {
    const { rows, overflowLabel, unit } = content(t);
    return mountReact(root, h('div', null, rows.map(({ id, items, value, actions, ...props }) => h('div', { key: id, 'data-row': id }, h(Tabs, {
      ...props, overflowLabel, defaultValue: value, actions: actions?.map((action) => h(Button, { key: action, variant: 'ghost', size: 'sm' }, action)),
      items: items.map(({ count, ...item }) => ({ ...item, content: h('p', null, item.content), label: count ? h(Fragment, null, item.label, ' ', h(Badge, null, count, h('span', { className: 'hw-sr-only' }, ` ${unit}`))) : item.label })),
    } as TabsProps)))));
  },
  vue(root, { t }) {
    const { rows, overflowLabel, unit } = content(t);
    return mountVue(root, { render: () => rows.map(({ id, items, value, actions, ...props }) => vh('div', { key: id, 'data-row': id }, vh(VueTabs, { ...props, overflowLabel, defaultValue: value, items }, {
      tab: ({ item }: { item: Item }) => item.count ? [item.label, ' ', vh(VueBadge, null, () => [item.count, vh('span', { class: 'hw-sr-only' }, ` ${unit}`)])] : item.label,
      panel: ({ item }: { item: Item }) => vh('p', item.content),
      ...(actions ? { actions: () => actions.map((action) => vh(VueButton, { key: action, variant: 'ghost', size: 'sm' }, () => action)) } : {}),
    }))) });
  },
  angular(root, { t }) {
    const text = content(t);
    @Component({
      selector: 'fixture-tabs-parts',
      standalone: true,
      imports: [HwBadgeComponent, HwButtonDirective, HwTabComponent, HwTabLabelDirective, HwTabsComponent],
      template: `@for (row of text.rows; track row.id) {<div [attr.data-row]="row.id"><hw-tabs [label]="row.label" [overflowLabel]="text.overflowLabel" [value]="row.value ?? ''" [align]="row.align ?? 'start'" [overflow]="row.overflow ?? 'menu'" [orientation]="row.orientation ?? 'horizontal'">
        @if (row.actions) {<ng-container hwTabsActions>@for (action of row.actions; track action) {<button hwButton variant="ghost" size="sm">{{ action }}</button>}</ng-container>}
        @for (item of row.items; track item.value) {<hw-tab [value]="item.value" [label]="item.label" [disabled]="!!item.disabled">@if (item.count) {<ng-template hwTabLabel>{{ item.label }} <hw-badge>{{ item.count }}<span class="hw-sr-only"> {{ text.unit }}</span></hw-badge></ng-template>}<p>{{ item.content }}</p></hw-tab>}
      </hw-tabs></div>}`,
    })
    class FixtureTabsParts { text = text; }
    return mountAngular(root, FixtureTabsParts);
  },
} satisfies FixtureCase;
