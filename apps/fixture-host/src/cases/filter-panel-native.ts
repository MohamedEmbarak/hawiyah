// filter-panel-native: a filter panel that is a plain native form. The application gives no action for applying or
// clearing, so the browser submits the form to its address with GET, and a native reset button restores the defaults. The
// filters are a search field, two dates and a range, one of them outside a group, and a closed group with a default value.
import { Component } from '@angular/core';
import { HwButtonDirective, HwCheckboxComponent, HwDatePickerComponent, HwFilterGroupComponent, HwFilterPanelComponent, HwRangeSliderComponent, HwSearchFieldComponent } from '@hawiyah/angular';
import { Button, Checkbox, DatePicker, FilterGroup, FilterPanel, RangeSlider, SearchField } from '@hawiyah/react';
import { createFilterPanel, enhance } from '@hawiyah/vanilla';
import { Button as VueButton, Checkbox as VueCheckbox, DatePicker as VueDatePicker, FilterGroup as VueFilterGroup, FilterPanel as VueFilterPanel, RangeSlider as VueRangeSlider, SearchField as VueSearchField } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';
import { filterTexts, statuses } from '../shared/requests';

const content = (t: FixtureContext['t'], lang: string) => ({
  ...filterTexts(t),
  search: t('Search the services', 'البحث في الخدمات'), searchValue: t('licence', 'رخصة'), clearSearch: t('Clear the search', 'مسح البحث'),
  dates: t('Submission date', 'تاريخ التقديم'), from: t('From', 'من تاريخ'), to: t('To', 'إلى تاريخ'),
  days: t('Processing time in days', 'مدة المعالجة بالأيام'), shortest: t('Shortest', 'الأدنى'), longest: t('Longest', 'الأعلى'),
  approved: statuses(t)[2]!.label, reset: t('Reset', 'استعادة القيم'),
  date: {
    locale: lang, placeholder: 'YYYY-MM-DD', calendarLabel: t('Choose a date', 'اختيار التاريخ'), openLabel: t('Open the calendar', 'فتح التقويم'), closeLabel: t('Close', 'إغلاق'), previousLabel: t('Previous month', 'الشهر السابق'), nextLabel: t('Next month', 'الشهر التالي'),
    calendarSystemLabel: t('Calendar system', 'نظام التقويم'), gregorianLabel: t('Gregorian', 'ميلادي'), hijriLabel: t('Hijri (Umm al-Qura)', 'هجري (أم القرى)'), rangeLabel: t('Supported range', 'النطاق المدعوم'),
    invalidMessage: t('Enter a date in the form YYYY-MM-DD.', 'أدخل التاريخ بالصيغة YYYY-MM-DD.'), unsupportedMessage: t('This date is outside the supported Umm al-Qura range.', 'هذا التاريخ خارج النطاق المدعوم لتقويم أم القرى.'),
  },
});

const fixture: FixtureCase = {
  vanilla(root, { t, lang }) {
    const text = content(t, lang);
    const kebab = (name: string) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
    const date = (name: string, label: string, value: string) => `<div class="hw-date-picker" data-hw="date-picker" ${Object.entries(text.date).filter(([key]) => !['placeholder', 'calendarLabel', 'openLabel', 'closeLabel'].includes(key)).map(([key, shown]) => `data-hw-${kebab(key)}="${shown}"`).join(' ')}><label class="hw-label" for="vanilla-${name}">${label}</label><div class="hw-date-picker-control"><input class="hw-input" id="vanilla-${name}" type="text" placeholder="${text.date.placeholder}" data-hw-date-input name="${name}" value="${value}"><button type="button" data-hw-date-trigger aria-label="${text.date.openLabel}"></button></div><dialog class="hw-dialog" data-hw-date-dialog aria-label="${text.date.calendarLabel}"><header class="hw-dialog-header"><h2>${text.date.calendarLabel}</h2><button class="hw-button" data-variant="ghost" type="button" data-hw-date-close>${text.date.closeLabel}</button></header><div class="hw-dialog-body"><div class="hw-calendar" data-hw-date-calendar></div></div></dialog></div>`;
    html(
      root,
      `<div class="hw-sidebar"><form class="hw-filter-panel" method="get" action="/requests">
<button type="button" class="hw-button hw-filter-panel-toggle" data-variant="outline" data-size="md"><span class="hw-icon" data-icon="filter-horizontal" aria-hidden="true"></span>${text.filterLabel}</button>
<div class="hw-filter-panel-content">
<div class="hw-field hw-search-field" data-hw="search-field"><label class="hw-label" for="vanilla-q">${text.search}</label><div class="hw-input-group"><div class="hw-search-control"><input class="hw-input" id="vanilla-q" name="q" type="search" value="${text.searchValue}" data-hw-search-input><button class="hw-button hw-search-clear" type="button" data-variant="ghost" data-size="md" aria-label="${text.clearSearch}" data-hw-search-clear></button></div></div></div>
<details class="hw-filter-group" open><summary class="hw-filter-group-summary">${text.dates}</summary><div class="hw-filter-group-content">${date('from', text.from, '2026-01-01')}${date('to', text.to, '')}</div></details>
<fieldset class="hw-field hw-range-slider" data-hw="range-slider"><legend class="hw-label">${text.days}</legend><div class="hw-range-slider-labels"><span><label class="hw-label" for="vanilla-days-lower">${text.shortest}</label></span><span><label class="hw-label" for="vanilla-days-upper">${text.longest}</label></span></div><div class="hw-range-slider-track"><input class="hw-slider" type="range" id="vanilla-days-lower" name="days" min="1" max="30" value="5" data-hw-lower><input class="hw-slider" type="range" id="vanilla-days-upper" name="days" min="1" max="30" value="20" data-hw-upper></div></fieldset>
<details class="hw-filter-group"><summary class="hw-filter-group-summary">${text.status}</summary><div class="hw-filter-group-content"><div class="hw-field"><label class="hw-choice" for="vanilla-approved"><input class="hw-checkbox" type="checkbox" id="vanilla-approved" name="status" value="approved" checked>${text.approved}</label></div></div></details>
<button type="reset" class="hw-button" data-variant="secondary" data-size="md">${text.reset}</button>
<div class="hw-filter-panel-actions"><button type="submit" class="hw-button" data-variant="primary" data-size="md">${text.applyLabel}</button></div>
</div></form><div></div></div>`.replaceAll('\n', ''),
    );
    const panel = createFilterPanel(root.querySelector('form')!, { label: text.label }), release = enhance(root);
    return () => { release(); panel.destroy(); };
  },
  react(root, { t, lang }) {
    const text = content(t, lang);
    return mountReact(root, h('div', { className: 'hw-sidebar' },
      h(FilterPanel, { label: text.label, filterLabel: text.filterLabel, applyLabel: text.applyLabel, action: '/requests' },
        h(SearchField, { label: text.search, name: 'q', defaultValue: text.searchValue, clearLabel: text.clearSearch }),
        h(FilterGroup, { label: text.dates }, h(DatePicker, { ...text.date, label: text.from, name: 'from', defaultValue: '2026-01-01' }), h(DatePicker, { ...text.date, label: text.to, name: 'to' })),
        h(RangeSlider, { label: text.days, lowerLabel: text.shortest, upperLabel: text.longest, name: 'days', min: 1, max: 30, defaultValue: [5, 20] }),
        h(FilterGroup, { label: text.status, defaultOpen: false }, h(Checkbox, { label: text.approved, name: 'status', value: 'approved', defaultChecked: true })),
        h(Button, { type: 'reset', variant: 'secondary' }, text.reset)),
      h('div')));
  },
  vue(root, { t, lang }) {
    const text = content(t, lang);
    return mountVue(root, { render: () => vh('div', { class: 'hw-sidebar' }, [
      vh(VueFilterPanel, { label: text.label, filterLabel: text.filterLabel, applyLabel: text.applyLabel, action: '/requests' }, () => [
        vh(VueSearchField, { label: text.search, name: 'q', defaultValue: text.searchValue, clearLabel: text.clearSearch }),
        vh(VueFilterGroup, { label: text.dates }, () => [vh(VueDatePicker, { ...text.date, label: text.from, name: 'from', defaultValue: '2026-01-01' }), vh(VueDatePicker, { ...text.date, label: text.to, name: 'to' })]),
        vh(VueRangeSlider, { label: text.days, lowerLabel: text.shortest, upperLabel: text.longest, name: 'days', min: 1, max: 30, defaultValue: [5, 20] }),
        vh(VueFilterGroup, { label: text.status, defaultOpen: false }, () => vh(VueCheckbox, { label: text.approved, name: 'status', value: 'approved', defaultValue: true })),
        vh(VueButton, { type: 'reset', variant: 'secondary' }, () => text.reset),
      ]),
      vh('div'),
    ]) });
  },
  angular(root, { t, lang }) {
    const text = content(t, lang);
    const date = '[locale]="text.date.locale" [placeholder]="text.date.placeholder" [calendarLabel]="text.date.calendarLabel" [openLabel]="text.date.openLabel" [closeLabel]="text.date.closeLabel" [previousLabel]="text.date.previousLabel" [nextLabel]="text.date.nextLabel" [calendarSystemLabel]="text.date.calendarSystemLabel" [gregorianLabel]="text.date.gregorianLabel" [hijriLabel]="text.date.hijriLabel" [rangeLabel]="text.date.rangeLabel" [invalidMessage]="text.date.invalidMessage" [unsupportedMessage]="text.date.unsupportedMessage"';
    @Component({
      selector: 'fixture-native-filters',
      standalone: true,
      imports: [HwButtonDirective, HwCheckboxComponent, HwDatePickerComponent, HwFilterGroupComponent, HwFilterPanelComponent, HwRangeSliderComponent, HwSearchFieldComponent],
      template: `<div class="hw-sidebar"><hw-filter-panel [label]="text.label" [filterLabel]="text.filterLabel" [applyLabel]="text.applyLabel" action="/requests">
<hw-search-field [label]="text.search" name="q" [value]="text.searchValue" [clearLabel]="text.clearSearch" />
<hw-filter-group [label]="text.dates"><hw-date-picker ${date} [label]="text.from" name="from" value="2026-01-01" /><hw-date-picker ${date} [label]="text.to" name="to" /></hw-filter-group>
<hw-range-slider [label]="text.days" [lowerLabel]="text.shortest" [upperLabel]="text.longest" lowerName="days" upperName="days" [min]="1" [max]="30" [value]="[5, 20]" />
<hw-filter-group [label]="text.status" [open]="false"><hw-checkbox [label]="text.approved" name="status" submitValue="approved" [value]="true" /></hw-filter-group>
<button hwButton type="reset" variant="secondary">{{ text.reset }}</button></hw-filter-panel><div></div></div>`,
    })
    class FixtureNativeFilters { text = text; }
    return mountAngular(root, FixtureNativeFilters);
  },
};

export default fixture;
