// filter-panel: a filter panel beside the filters in use, as a request list shows them. The panel has the active count,
// the clear button, an open group of checkboxes of which one is disabled, an open group with a text field that carries an
// error and a select, and a closed group with a long label. The application applies and clears: applying is recorded,
// clearing empties the applied filters, and removing a filter takes its chip out of the list and changes the count.
import { Component, signal } from '@angular/core';
import { HwAppliedFiltersComponent, HwCheckboxComponent, HwFilterGroupComponent, HwFilterPanelComponent, HwSelectComponent, HwTextFieldComponent } from '@hawiyah/angular';
import type { AppliedFilterItem } from '@hawiyah/core';
import { AppliedFilters, Checkbox, FilterGroup, FilterPanel, Select, TextField } from '@hawiyah/react';
import { createAppliedFilters, createFilterPanel, enhance } from '@hawiyah/vanilla';
import { AppliedFilters as VueAppliedFilters, Checkbox as VueCheckbox, FilterGroup as VueFilterGroup, FilterPanel as VueFilterPanel, Select as VueSelect, TextField as VueTextField } from '@hawiyah/vue';
import { useState } from 'react';
import { h as vh, ref } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';
import { filterTexts, recorder, regions, statuses } from '../shared/requests';

const content = (t: FixtureContext['t']) => ({
  ...filterTexts(t),
  statuses: statuses(t).map((option) => ({ ...option, checked: ['review', 'approved'].includes(option.value), disabled: option.value === 'rejected' })),
  regions: regions(t),
  entities: t('Entities that take part in the review and approval of the request', 'الجهات المشاركة في دراسة الطلب واعتماده، ومنها الجهات المرتبطة بالخدمة في المناطق والمحافظات'),
  municipality: t('Municipality', 'الأمانة'),
  applied: [
    { id: 'review', label: t('Status: Under review', 'الحالة: قيد المراجعة') },
    { id: 'approved', label: t('Status: Approved', 'الحالة: معتمد') },
    { id: 'entity', label: t('Entity: General Directorate of Construction Licences, Deputyship for Technical Affairs', 'الجهة: الإدارة العامة للتراخيص الإنشائية في وكالة الشؤون الفنية بوزارة البلديات والإسكان') },
  ] as AppliedFilterItem[],
});

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const text = content(t), record = recorder(root);
    const checkbox = (id: string, name: string, value: string, label: string, state = '') => `<div class="hw-field"><label class="hw-choice" for="${id}"><input class="hw-checkbox" type="checkbox" id="${id}" name="${name}" value="${value}"${state}>${label}</label></div>`;
    html(
      root,
      `<div class="hw-sidebar"><form class="hw-filter-panel" method="get">
<button type="button" class="hw-button hw-filter-panel-toggle" data-variant="outline" data-size="md"><span class="hw-icon" data-icon="filter-horizontal" aria-hidden="true"></span>${text.filterLabel}</button>
<div class="hw-filter-panel-content">
<details class="hw-filter-group" open><summary class="hw-filter-group-summary">${text.status}</summary><div class="hw-filter-group-content">${text.statuses.map((option) => checkbox(`vanilla-${option.value}`, 'status', option.value, option.label, `${option.checked ? ' checked' : ''}${option.disabled ? ' disabled' : ''}`)).join('')}</div></details>
<details class="hw-filter-group" open><summary class="hw-filter-group-summary">${text.details}</summary><div class="hw-filter-group-content"><div class="hw-field"><label class="hw-label" for="vanilla-number" id="vanilla-number-label">${text.number}</label><input class="hw-input" id="vanilla-number" name="number" value="REQ-9999" pattern="REQ-[0-9]{4}" aria-invalid="true" aria-describedby="vanilla-number-hint vanilla-number-error"><p class="hw-hint" id="vanilla-number-hint">${text.numberHint}</p><p class="hw-error" id="vanilla-number-error">${text.numberError}</p></div><div class="hw-field"><label class="hw-label" for="vanilla-region" id="vanilla-region-label">${text.region}</label><select class="hw-select" id="vanilla-region" name="region"><option value="">${text.anyRegion}</option>${text.regions.map((option) => `<option value="${option.value}">${option.label}</option>`).join('')}</select></div></div></details>
<details class="hw-filter-group"><summary class="hw-filter-group-summary">${text.entities}</summary><div class="hw-filter-group-content">${checkbox('vanilla-municipality', 'entity', 'municipality', text.municipality)}</div></details>
<div class="hw-filter-panel-actions"><button type="submit" class="hw-button" data-variant="primary" data-size="md">${text.applyLabel}</button><button type="button" class="hw-button" data-variant="ghost" data-size="md" data-hw-clear>${text.clearLabel}</button></div>
</div></form><div><div class="hw-applied-filters"></div></div></div>`.replaceAll('\n', ''),
    );
    let items = text.applied;
    const show = () => { panel.setActiveCount(items.length); applied.setItems(items); };
    const panel = createFilterPanel(root.querySelector('form')!, {
      label: text.label, activeCount: items.length, getActiveMessage: text.getActiveMessage,
      onOpenChange: (open) => record({ open }), onApply: (data) => record({ apply: [...data] }), onClear: () => { record({ clear: true }); items = []; show(); },
    });
    const applied = createAppliedFilters(root.querySelector<HTMLElement>('.hw-applied-filters')!, {
      label: text.appliedLabel, items, getRemoveLabel: text.getRemoveLabel, onRemove: (id) => { record({ remove: id }); items = items.filter((item) => item.id !== id); show(); },
    });
    const release = enhance(root);
    return () => { release(); applied.destroy(); panel.destroy(); };
  },
  react(root, { t }) {
    const text = content(t), record = recorder(root);
    function Filters() {
      const [items, setItems] = useState(text.applied);
      return h('div', { className: 'hw-sidebar' },
        h(FilterPanel, {
          label: text.label, filterLabel: text.filterLabel, applyLabel: text.applyLabel, clearLabel: text.clearLabel, activeCount: items.length, getActiveMessage: text.getActiveMessage,
          onOpenChange: (open: boolean) => record({ open }), onApply: (data: FormData) => record({ apply: [...data] }), onClear: () => { record({ clear: true }); setItems([]); },
        },
        h(FilterGroup, { label: text.status }, text.statuses.map((option) => h(Checkbox, { key: option.value, label: option.label, name: 'status', value: option.value, defaultChecked: option.checked, disabled: option.disabled }))),
        h(FilterGroup, { label: text.details },
          h(TextField, { label: text.number, hint: text.numberHint, error: text.numberError, name: 'number', defaultValue: 'REQ-9999', pattern: 'REQ-[0-9]{4}' }),
          h(Select, { label: text.region, name: 'region', placeholder: text.anyRegion, options: text.regions })),
        h(FilterGroup, { label: text.entities, defaultOpen: false }, h(Checkbox, { label: text.municipality, name: 'entity', value: 'municipality' }))),
        h('div', null, h(AppliedFilters, { label: text.appliedLabel, items, getRemoveLabel: text.getRemoveLabel, onRemove: (id: string) => { record({ remove: id }); setItems(items.filter((item) => item.id !== id)); } })));
    }
    return mountReact(root, h(Filters));
  },
  vue(root, { t }) {
    const text = content(t), record = recorder(root), items = ref(text.applied);
    return mountVue(root, { render: () => vh('div', { class: 'hw-sidebar' }, [
      vh(VueFilterPanel, {
        label: text.label, filterLabel: text.filterLabel, applyLabel: text.applyLabel, clearLabel: text.clearLabel, activeCount: items.value.length, getActiveMessage: text.getActiveMessage,
        'onUpdate:open': (open: boolean) => record({ open }), onApply: (data: FormData) => record({ apply: [...data] }), onClear: () => { record({ clear: true }); items.value = []; },
      }, () => [
        vh(VueFilterGroup, { label: text.status }, () => text.statuses.map((option) => vh(VueCheckbox, { key: option.value, label: option.label, name: 'status', value: option.value, defaultValue: option.checked, disabled: option.disabled }))),
        vh(VueFilterGroup, { label: text.details }, () => [
          vh(VueTextField, { label: text.number, hint: text.numberHint, error: text.numberError, name: 'number', defaultValue: 'REQ-9999', pattern: 'REQ-[0-9]{4}' }),
          vh(VueSelect, { label: text.region, name: 'region', placeholder: text.anyRegion, options: text.regions }),
        ]),
        vh(VueFilterGroup, { label: text.entities, defaultOpen: false }, () => vh(VueCheckbox, { label: text.municipality, name: 'entity', value: 'municipality' })),
      ]),
      vh('div', vh(VueAppliedFilters, { label: text.appliedLabel, items: items.value, getRemoveLabel: text.getRemoveLabel, onRemove: (id: string) => { record({ remove: id }); items.value = items.value.filter((item) => item.id !== id); } })),
    ]) });
  },
  angular(root, { t }) {
    const text = content(t), record = recorder(root);
    @Component({
      selector: 'fixture-filters',
      standalone: true,
      imports: [HwAppliedFiltersComponent, HwCheckboxComponent, HwFilterGroupComponent, HwFilterPanelComponent, HwSelectComponent, HwTextFieldComponent],
      template: `<div class="hw-sidebar"><hw-filter-panel [label]="text.label" [filterLabel]="text.filterLabel" [applyLabel]="text.applyLabel" [clearLabel]="text.clearLabel" [activeCount]="items().length" [getActiveMessage]="text.getActiveMessage" (openChange)="record({open: $event})" (applied)="apply($event)" (cleared)="clear()">
<hw-filter-group [label]="text.status">@for (option of text.statuses; track option.value) {<hw-checkbox [label]="option.label" name="status" [submitValue]="option.value" [value]="option.checked" [disabled]="option.disabled" />}</hw-filter-group>
<hw-filter-group [label]="text.details"><hw-text-field [label]="text.number" [hint]="text.numberHint" [error]="text.numberError" name="number" value="REQ-9999" pattern="REQ-[0-9]{4}" /><hw-select [label]="text.region" name="region" [placeholder]="text.anyRegion" [options]="text.regions" /></hw-filter-group>
<hw-filter-group [label]="text.entities" [open]="false"><hw-checkbox [label]="text.municipality" name="entity" submitValue="municipality" /></hw-filter-group></hw-filter-panel>
<div><hw-applied-filters [label]="text.appliedLabel" [items]="items()" [getRemoveLabel]="text.getRemoveLabel" (removed)="remove($event)" /></div></div>`,
    })
    class FixtureFilters {
      text = text;
      record = record;
      items = signal(text.applied);
      apply(data: FormData) { record({ apply: [...data] }); }
      clear() { record({ clear: true }); this.items.set([]); }
      remove(id: string) { record({ remove: id }); this.items.update((items) => items.filter((item) => item.id !== id)); }
    }
    return mountAngular(root, FixtureFilters);
  },
};

export default fixture;
