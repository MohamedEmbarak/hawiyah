<!-- Checked by public-types.test.ts with vue-tsc and strict templates. No test renders it. -->
<script setup lang="ts">
import { ref } from 'vue';
import { Accordion, Breadcrumb, Calendar, Card, CheckboxGroup, Combobox, DatePicker, Dialog, Drawer, FileDropzone, FileUpload, HawiyahProvider, Link, Menu, MultiSelect, NavigationDrawer, PageHeader, PageNavigation, Pagination, PinInput, Popover, RadioGroup, RangeSlider, Rating, ResultsView, Tabs, TagInput, TextField, ToggleGroup, TreeView } from '@hawiyah/vue';

const given: readonly string[] = ['a'], options = [{ value: 'a', label: 'A' }], text = (value: unknown) => String(value);
const values = ref<string[]>([]), value = ref('a'), either = ref<string | string[]>([]), several = ref(false), files = ref<File[]>([]), pair = ref<[number, number]>([0, 1]);

const field = ref<InstanceType<typeof TextField>>(), city = ref<InstanceType<typeof Combobox>>(), month = ref<InstanceType<typeof Calendar>>(), results = ref<InstanceType<typeof ResultsView>>();
const dialog = ref<InstanceType<typeof Dialog>>(), drawer = ref<InstanceType<typeof Drawer>>(), menu = ref<InstanceType<typeof NavigationDrawer>>(), note = ref<InstanceType<typeof Popover>>(), actions = ref<InstanceType<typeof Menu>>();
// One `focus()` for every component with a control, and the element that it belongs to.
const controls = [ref<InstanceType<typeof Link>>(), ref<InstanceType<typeof Card>>(), ref<InstanceType<typeof RadioGroup>>(), ref<InstanceType<typeof ToggleGroup>>(), ref<InstanceType<typeof TreeView>>(), ref<InstanceType<typeof Tabs>>(), ref<InstanceType<typeof Menu>>(), ref<InstanceType<typeof PageHeader>>()];
const sites = ref<InstanceType<typeof CheckboxGroup>>();
function use(event: Event, trigger: HTMLElement) {
  for (const control of controls) { control.value?.focus({ preventScroll: true }); control.value?.element?.closest('form'); }
  sites.value?.element?.setCustomValidity('');
  field.value?.focus(); field.value?.element?.setSelectionRange(0, 1); city.value?.show(); city.value?.close(); month.value?.focus(); results.value?.focus({ preventScroll: true });
  dialog.value?.show(trigger); dialog.value?.show(event); dialog.value?.close(); dialog.value?.element?.showModal(); drawer.value?.show(); drawer.value?.close(); menu.value?.show(trigger); menu.value?.close(); note.value?.show(); note.value?.close(); actions.value?.show(); actions.value?.close();
}
defineExpose({ use });
</script>

<template>
  <TreeView label="Sections" :items="[]" :get-expand-label="text" :get-collapse-label="text" :expanded="given" @update:expanded="values = $event" />
  <TreeView v-model:expanded="values" label="Sections" :items="[]" :get-expand-label="text" :get-collapse-label="text" />
  <Accordion :items="[]" :expanded="given" @update:expanded="values = $event" />
  <MultiSelect label="Sites" search-label="Filter" empty-message="None" :get-results-message="text" :options="options" :model-value="given" @update:model-value="values = $event" />
  <MultiSelect v-model="values" label="Sites" search-label="Filter" empty-message="None" :get-results-message="text" :options="options" />
  <TagInput label="Tags" :get-remove-label="text" :model-value="given" @update:model-value="values = $event" />
  <CheckboxGroup label="Sites" :options="options" :model-value="given" @update:model-value="values = $event" />
  <ToggleGroup label="Days" multiple :options="options" :model-value="given" @update:model-value="values = $event" />
  <ToggleGroup v-model="values" label="Days" multiple :options="options" />
  <ToggleGroup v-model="value" label="Day" :options="options" />
  <ToggleGroup v-model="either" label="Days" :multiple="several" :options="options" />
  <RangeSlider label="Fee" lower-label="From" upper-label="To" :model-value="[0, 1] as const" @update:model-value="pair = $event" />
  <FileUpload label="Files" @update:files="files = $event" />
  <FileDropzone label="Files" drop-label="Drop" @update:files="files = $event" @reject="files = $event" />
  <Breadcrumb label="Path" expand-label="Show all pages" :items="[{ label: 'Home', href: '/' }, { label: 'Requests' }]">
    <template #item="{ item, index, current }">{{ item.label.trim() }} {{ index.toFixed() }} <b v-if="current === true">!</b></template>
  </Breadcrumb>
  <Tabs label="Request" overflow-label="More sections" align="fill" mount="visited" :items="[{ value: 'files', label: 'Files' }]">
    <template #tab="{ item, index, selected }">{{ item.label.trim() }} {{ index.toFixed() }} <b v-if="selected === true">!</b></template>
    <template #panel="{ item, index }">{{ item.value.trim() }} {{ index.toFixed() }}</template>
    <template #actions><button type="button">Print</button></template>
  </Tabs>
  <!-- @vue-expect-error The tabs stand at the start, in the center, at the end or over the whole width. -->
  <Tabs label="Request" overflow-label="More sections" align="between" :items="[]" />
  <PageNavigation label="Pages of the guide" :previous="{ href: '/start', label: 'Previous page' }" :next="{ href: '/fees', label: 'Next page', title: 'Fees' }" />
  <!-- @vue-expect-error A link to a page needs its address. -->
  <PageNavigation label="Pages of the guide" :next="{ label: 'Next page' }" />
  <HawiyahProvider :texts="{ closeLabel: 'Close', getPageLabel: 'Page {page}', getGapLabel: (start, end) => `${start.toFixed()} to ${end.toFixed()}`, components: { Dialog: { closeLabel: 'Close window' } } }" locale="en-GB" calendar="islamic-umalqura">
    <Dialog title="Terms" />
    <Pagination label="Results" :total-pages="9" get-page-label="Go to page {page}" />
  </HawiyahProvider>
  <!-- The native attributes that reach the control of a component with more than one element. -->
  <Rating id="a" label="Rating" :get-rating-label="text" name="a" form="f" />
  <Calendar id="b" locale="en" previous-label="Previous" next-label="Next" name="b" form="f" />
  <DatePicker id="c" label="Date" locale="en" previous-label="Previous" next-label="Next" open-label="Open" close-label="Close" invalid-message="Not a date" unsupported-message="Outside the calendar" range-label="Range" calendar-label="Calendar" name="c" form="f" placeholder="2026-01-02" autocomplete="bday" />
  <PinInput id="d" label="Code" name="d" form="f" placeholder="000000" />
  <TagInput id="e" label="Tags" :get-remove-label="text" name="e" form="f" placeholder="Add a tag" />
  <MultiSelect id="f" label="Sites" search-label="Filter" empty-message="None" :get-results-message="text" :options="options" name="f" form="f" placeholder="City" />
  <Combobox id="g" label="City" empty-message="None" :get-results-message="text" :options="options" name="g" form="f" placeholder="City" />
  <FileDropzone id="h" label="Files" drop-label="Drop" name="h" form="f" />
</template>
