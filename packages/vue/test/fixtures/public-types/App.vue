<!-- Checked by public-types.test.ts with vue-tsc and strict templates. No test renders it. -->
<script setup lang="ts">
import { ref } from 'vue';
import { Accordion, AppliedFilters, Breadcrumb, Button, Calendar, Card, Carousel, CheckboxGroup, Combobox, DataTable, DatePicker, DescriptionList, Dialog, Drawer, Field, FileDropzone, FileUpload, FileUploadList, HawiyahProvider, Link, Menu, MultiSelect, NavigationDrawer, NotificationList, PageHeader, Pagination, PinInput, Popover, RadioGroup, RangeSlider, Rating, ResultsView, SecondaryNav, ServiceDetails, SideNavigation, Stepper, StepProgress, SummaryList, Table, Tabs, TagInput, TextField, Timeline, ToastRegion, ToggleGroup, TreeView } from '@hawiyah/vue';
import type { ButtonVariant } from '@hawiyah/vue';

const given: readonly string[] = ['a'], options = [{ value: 'a', label: 'A' }], text = (value: unknown) => String(value);
const values = ref<string[]>([]), value = ref('a'), either = ref<string | string[]>([]), several = ref(false), files = ref<File[]>([]), pair = ref<[number, number]>([0, 1]);

const field = ref<InstanceType<typeof TextField>>(), city = ref<InstanceType<typeof Combobox>>(), month = ref<InstanceType<typeof Calendar>>(), results = ref<InstanceType<typeof ResultsView>>();
const dialog = ref<InstanceType<typeof Dialog>>(), drawer = ref<InstanceType<typeof Drawer>>(), menu = ref<InstanceType<typeof NavigationDrawer>>(), note = ref<InstanceType<typeof Popover>>(), actions = ref<InstanceType<typeof Menu>>();
// One `focus()` for every component with a control, and the element that it belongs to.
const controls = [ref<InstanceType<typeof Link>>(), ref<InstanceType<typeof Card>>(), ref<InstanceType<typeof RadioGroup>>(), ref<InstanceType<typeof ToggleGroup>>(), ref<InstanceType<typeof TreeView>>(), ref<InstanceType<typeof Tabs>>(), ref<InstanceType<typeof Menu>>(), ref<InstanceType<typeof PageHeader>>()];
const sites = ref<InstanceType<typeof CheckboxGroup>>();
// An entry carries fields of the application, which a slot and a function that receive it know. An interface is no index type.
interface Permit { id: string; value: string; label: string; title: string; term: string; description: string; message: string; name: string; href: string; status: 'complete'; office: string }
const rows: Permit[] = [{ id: 'a', value: 'a', label: 'A', title: 'A', term: 'A', description: 'A', message: 'A', name: 'A', href: '/a', status: 'complete', office: 'Riyadh' }];
const look: ButtonVariant = 'secondary', office = (item: { office: string }) => item.office.toUpperCase();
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
  <Accordion :items="rows"><template #title="{ item, index }">{{ item.office.toUpperCase() }} {{ index.toFixed() }}</template><template #content="{ item }">{{ item.office.toUpperCase() }}</template></Accordion>
  <Tabs label="A" :items="rows"><template #tab="{ item }">{{ item.office.toUpperCase() }}</template><template #panel="{ item, index }">{{ item.office.toUpperCase() }} {{ index.toFixed() }}</template></Tabs>
  <Carousel label="A" :slides="rows" previous-label="B" next-label="N" get-slide-label="{position}" empty-label="None"><template #slide="{ item }">{{ item.office.toUpperCase() }}</template></Carousel>
  <DescriptionList :items="rows"><template #item="{ item }">{{ item.office.toUpperCase() }}</template></DescriptionList>
  <Timeline label="A" :items="rows"><template #item="{ item }">{{ item.office.toUpperCase() }}</template></Timeline>
  <NotificationList label="A" empty-message="None" :items="rows" :get-mark-read-label="item => item.office.toUpperCase()" :get-dismiss-label="item => item.office.toUpperCase()"><template #item="{ item }">{{ item.office.toUpperCase() }}</template></NotificationList>
  <SummaryList :items="rows" missing-message="None" :get-action-label="(action, item) => action.label + item.office.toUpperCase()"><template #item="{ item }">{{ item.office.toUpperCase() }}</template></SummaryList>
  <Table caption="A" empty-message="None" :columns="[{ key: 'office', label: 'Office', cell: row => row.office.toUpperCase() }]" :rows="rows" :row-key="row => row.office"><template #cell-office="{ row, index, column }">{{ row.office.toUpperCase() }} {{ index.toFixed() }} {{ column.label.trim() }}</template></Table>
  <DataTable caption="A" empty-message="None" locale="en-GB" get-sort-label="{label}" :columns="[{ key: 'office', label: 'Office' }]" :rows="rows" :row-key="row => row.office"><template #cell-office="{ row }">{{ row.office.toUpperCase() }}</template></DataTable>
  <!-- An empty list has no entry to read the type from. -->
  <Carousel label="A" :slides="[]" previous-label="B" next-label="N" get-slide-label="{position}" empty-label="None"><template #slide="{ item }">{{ item.title }}</template></Carousel>
  <NotificationList label="A" empty-message="None" :items="[]" :get-dismiss-label="item => item.title"><template #item="{ item }">{{ item.title }}</template></NotificationList>
  <Table caption="A" empty-message="None" :columns="[{ key: 'office', label: 'Office' }]" :rows="[]" :row-key="row => row.id"><template #cell-office="{ row }">{{ row.office }}</template></Table>
  <TreeView label="A" :items="rows" :get-expand-label="item => item.office.toUpperCase()" :get-collapse-label="office" />
  <ToastRegion label="A" :messages="rows" :get-dismiss-label="message => message.office.toUpperCase()" />
  <AppliedFilters label="A" :items="rows" :get-remove-label="item => item.office.toUpperCase()" @remove="value = $event" />
  <StepProgress label="A" :items="rows" get-progress-label="{position}" :get-next-label="item => item.office.toUpperCase()" />
  <Menu label="A" :items="[{ value: 'a', label: 'A', office: 'Riyadh' }]"><template #trigger="{ attrs, open }"><Button v-bind="attrs" :variant="look">{{ open ? 'Close' : 'Open' }}</Button></template></Menu>
  <Breadcrumb label="A" :items="[{ label: 'A', office: 'Riyadh' }]" /><Stepper label="A" :items="[{ value: 'a', label: 'A', office: 'Riyadh' }]" /><SecondaryNav label="A" :items="[{ label: 'A', href: '/a', office: 'Riyadh' }]" />
  <SideNavigation id="sections" label="A" :items="[{ id: 'a', label: 'A', office: 'Riyadh' }]" /><FileUploadList label="A" :files="[{ id: 'a', name: 'A', status: 'selected', office: 'Riyadh' }]" />
  <NavigationDrawer id="menu" title="A" navigation-label="A" :items="[{ id: 'a', label: 'A', office: 'Riyadh' }]"><template #trigger="{ attrs, open }"><Button v-bind="attrs" :variant="open ? look : 'primary'">Menu</Button></template><template #footer="{ close }"><Button @click="close">Close</Button></template></NavigationDrawer>
  <Dialog title="Terms"><template #trigger="{ attrs, open }"><Button v-bind="attrs">{{ open ? 'Close' : 'Open' }}</Button></template><template #default="{ close }"><Button @click="close()">Close</Button></template></Dialog>
  <Popover label="Help"><template #trigger="{ attrs, open }"><Button v-bind="attrs">{{ open ? 'Close' : 'Open' }}</Button></template><template #default="{ close }"><Button @click="close()">Close</Button></template></Popover>
  <Field v-slot="{ id, describedby, invalid }" label="Name"><input :id="id.trim()" :aria-describedby="describedby?.trim()" :aria-invalid="invalid === true"></Field>
  <ServiceDetails title="A" requirements-label="A" :requirements="['One']"><template #requirement="{ item, index }">{{ item.trim() }} {{ index.toFixed() }}</template></ServiceDetails>
  <DescriptionList :items="rows"><template #item="{ item }">
    <!-- @vue-expect-error An entry has its own fields and no other. -->
    {{ item.branch }}
  </template></DescriptionList>
  <Dialog title="Terms">
    <!-- @vue-expect-error A slot has a name that the component declares. -->
    <template #heading>Terms</template>
  </Dialog>
</template>
