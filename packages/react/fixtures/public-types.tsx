// Type fixture for react.public-surface.test.tsx. It is compiled, never run: a line under @ts-expect-error must be an
// error (an unused marker is itself an error), and every other line must compile.
import { createRef, useState } from 'react';
import { Accordion, AppliedFilters, Breadcrumb, Combobox, ConfirmationPanel, CopyButton, DescriptionList, Dialog, Field, FileDropzone, FileUploadList, Link, Menu, MultiSelect, NavigationDrawer, NotificationList, PageHeader, RadioGroup, SecondaryNav, SideNavigation, StepProgress, Stepper, SummaryList, Tabs, Timeline, ToastRegion, ToggleGroup, TreeView } from '@hawiyah/react';
import type * as library from '@hawiyah/react';

const text = (value: unknown) => String(value), options = [{ value: 'a', label: 'A' }], given: readonly string[] = ['a'];
export function Accepted() {
  const [values, setValues] = useState<string[]>([]); const [files, setFiles] = useState<File[]>([]); const [value, setValue] = useState('a');
  const panel = createRef<library.ConfirmationPanelHandle>(), report = (result: library.CopyResult) => { void result.status; }, change = (event: library.SummaryListActionEvent) => { setValue(event.action); panel.current?.focus(); };
  const edit: library.SummaryListAction = { value: 'edit', label: 'Edit' };
  return <>
    <MultiSelect label="Sites" searchLabel="Filter" emptyMessage="None" getResultsMessage={text} options={options} value={given} onValueChange={setValues} />
    <TreeView label="Sections" items={[]} getExpandLabel={text} getCollapseLabel={text} expanded={values} onExpandedChange={setValues} />
    <ToggleGroup label="Days" multiple options={options} value={values} onValueChange={setValues} /><ToggleGroup label="Day" options={options} value={value} onValueChange={setValue} />
    <FileDropzone label="Files" dropLabel="Drop" onFilesChange={setFiles} onReject={setFiles} data-count={files.length} />
    <CopyButton text="A" label="Copy" copiedMessage="Copied" failedMessage="Failed" onCopyResult={report} />
    <SummaryList items={[{ id: 'a', term: 'Name', value: 'A', actions: [edit] }]} missingMessage="Missing" getActionLabel={text} onAction={change} /><ConfirmationPanel ref={panel} title="Sent" />
  </>;
}
/** A ref gives the native control or the root of the component, and `focus()` of both goes to the control. */
export function Refs() {
  const city = createRef<HTMLInputElement>(), day = createRef<HTMLFieldSetElement>(), tree = createRef<HTMLUListElement>(), page = createRef<HTMLElement>(), next = createRef<HTMLAnchorElement>(), terms = createRef<HTMLDialogElement>();
  const go = () => { for (const ref of [city, day, tree, page, next]) ref.current?.focus({ preventScroll: true }); terms.current?.close(); };
  return <>
    <PageHeader ref={page} title="Request" /><Combobox ref={city} label="City" options={options} emptyMessage="None" /><RadioGroup ref={day} label="Day" options={options} /><TreeView ref={tree} label="Sections" items={[]} />
    <Link ref={next} href="/next" onClick={go}>Next</Link><Dialog ref={terms} title="Terms" open={false} onOpenChange={go}>Text</Dialog>
  </>;
}
/** An entry carries fields of the application: a literal may name them, and a function that receives the entry knows them. */
const rows = [{ id: 'a', value: 'a', label: 'A', title: 'A', term: 'A', description: 'A', content: 'A', message: 'A', name: 'A', href: '/a', status: 'complete' as const, office: 'Riyadh' }];
export const Rows = () => <>
  <TreeView label="A" items={rows} getExpandLabel={item => item.office.toUpperCase()} getCollapseLabel={item => item.office.toUpperCase()} />
  <NotificationList label="A" emptyMessage="None" items={rows} onRead={text} onDismiss={text} getMarkReadLabel={item => item.office.toUpperCase()} getDismissLabel={item => item.office.toUpperCase()} />
  <ToastRegion label="A" messages={rows} onDismiss={text} getDismissLabel={message => message.office.toUpperCase()} />
  <SummaryList items={rows} missingMessage="None" getActionLabel={(action, item) => `${action.label} ${item.office.toUpperCase()}`} />
  <AppliedFilters label="A" items={rows} onRemove={text} getRemoveLabel={item => item.office.toUpperCase()} />
  <StepProgress label="A" items={rows} getProgressLabel="{position}" getNextLabel={item => item.office.toUpperCase()} />
  <Accordion items={[{ value: 'a', title: 'A', content: 'A', office: 'Riyadh' }]} /><Tabs label="A" items={[{ value: 'a', label: 'A', content: 'A', office: 'Riyadh' }]} />
  <Menu label="A" trigger={<button type="button" />} items={[{ value: 'a', label: 'A', office: 'Riyadh' }]} /><Breadcrumb label="A" items={[{ label: 'A', office: 'Riyadh' }]} /><Stepper label="A" items={[{ value: 'a', label: 'A', office: 'Riyadh' }]} />
  <DescriptionList items={[{ term: 'A', description: 'A', office: 'Riyadh' }]} /><Timeline label="A" items={[{ id: 'a', title: 'A', office: 'Riyadh' }]} /><SecondaryNav label="A" items={[{ label: 'A', href: '/a', office: 'Riyadh' }]} />
  <NavigationDrawer title="A" navigationLabel="A" items={[{ id: 'a', label: 'A', office: 'Riyadh' }]} /><SideNavigation label="A" items={[{ id: 'a', label: 'A', office: 'Riyadh' }]} />
  <FileUploadList label="A" files={[{ id: 'a', name: 'A', status: 'selected', office: 'Riyadh' }]} />
</>;
export const tree: library.TreeViewProps<(typeof rows)[number]> = { label: 'A', items: rows, getExpandLabel: item => item.office, getCollapseLabel: item => item.office };
export const wrapper: library.ToggleGroupProps & { multiple: true } = { label: 'Days', multiple: true, options, onValueChange: next => { next.push('b'); } };

// @ts-expect-error A component that reports a message of its own gives it the role; the application's error has none.
export const role = <Field label="A" error="B" errorRole="alert" />;
// @ts-expect-error A function that receives an entry knows its fields and no other.
export const unknown = <TreeView label="A" items={rows} getExpandLabel={item => item.branch} getCollapseLabel="A" />;
// @ts-expect-error A base type of several components is not part of the package.
export type Decoration = library.FieldDecoration;
// @ts-expect-error PortalHeaderProps and PortalLayoutHeaderProps are the types of the two components.
export type HeaderBase = library.PortalHeaderBaseProps;
// @ts-expect-error PortalFooterProps and PortalLayoutFooterProps are the types of the two components.
export type FooterContent = library.PortalFooterContentProps;
// @ts-expect-error ToggleGroupProps with `multiple` is the type of a multiple group.
export type Multiple = library.MultipleToggleGroupProps;
