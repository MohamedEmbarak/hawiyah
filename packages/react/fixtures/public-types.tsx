// Type fixture for react.public-surface.test.tsx. It is compiled, never run: a line under @ts-expect-error must be an
// error (an unused marker is itself an error), and every other line must compile.
import { createRef, useState } from 'react';
import { Combobox, ConfirmationPanel, CopyButton, Dialog, Field, FileDropzone, Link, MultiSelect, PageHeader, PageNavigation, Pagination, RadioGroup, SummaryList, Tabs, ToggleGroup, TreeView } from '@hawiyah/react';
import type * as library from '@hawiyah/react';

const text = (value: unknown) => String(value), options = [{ value: 'a', label: 'A' }], given: readonly string[] = ['a'];
export function Accepted() {
  const [values, setValues] = useState<string[]>([]); const [files, setFiles] = useState<File[]>([]); const [value, setValue] = useState('a');
  const panel = createRef<HTMLElement>(), report = (result: library.CopyResult) => { void result.status; }, change = (event: library.SummaryListActionEvent) => { setValue(event.action); panel.current?.focus(); };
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
export const wrapper: library.ToggleGroupProps & { multiple: true } = { label: 'Days', multiple: true, options, onValueChange: next => { next.push('b'); } };

// @ts-expect-error A component that reports a message of its own gives it the role; the application's error has none.
export const role = <Field label="A" error="B" errorRole="alert" />;
// @ts-expect-error A base type of several components is not part of the package.
export type Decoration = library.FieldDecoration;
// @ts-expect-error PortalHeaderProps and PortalLayoutHeaderProps are the types of the two components.
export type HeaderBase = library.PortalHeaderBaseProps;
// @ts-expect-error PortalFooterProps and PortalLayoutFooterProps are the types of the two components.
export type FooterContent = library.PortalFooterContentProps;
// @ts-expect-error ToggleGroupProps with `multiple` is the type of a multiple group.
export type Multiple = library.MultipleToggleGroupProps;

// What a tab shows, what stands at the end of the row and what a panel holds are nodes.
export const tabs = <Tabs label="Request" overflowLabel="More sections" align="fill" mount="visited" actions={<button type="button">Print</button>} items={[{ value: 'files', label: <>Files <b>3</b></>, content: null }]} />;
// @ts-expect-error The tabs stand at the start, in the center, at the end or over the whole width.
export const tabsBetween = <Tabs label="Request" overflowLabel="More sections" align="between" items={[]} />;

// The page before and the page after this one are links to addresses.
export const neighbours = <PageNavigation label="Pages of the guide" previous={{ href: '/start', label: 'Previous page' }} next={{ href: '/fees', label: 'Next page', title: 'Fees' }} />;
// @ts-expect-error A link to a page needs its address.
export const withoutAddress = <PageNavigation label="Pages of the guide" next={{ label: 'Next page' }} />;

// Pages are buttons with a page state, or links to addresses. Both know how many pages there are, or whether one follows.
const pages = { label: 'Pages', previousLabel: 'Previous page', nextLabel: 'Next page', getPageLabel: 'Page {page}', getGapLabel: 'Pages {start} to {end}', jumpLabel: 'Page', goLabel: 'Go' };
export const pagination = [<Pagination {...pages} totalPages={3} defaultPage={2} onPageChange={page => page.toFixed()} />, <Pagination {...pages} hasNextPage page={2} />, <Pagination {...pages} page={2} totalPages={3} getPageHref={page => `?page=${page}`} getStatusLabel={(page, total) => `${page} / ${total ?? '?'}`} display="compact" />];
// @ts-expect-error With links the application says which page shows.
export const linksWithoutPage = <Pagination {...pages} totalPages={3} getPageHref="?page={page}" />;
// @ts-expect-error With links the browser goes to the page, so nothing is reported.
export const linksWithCallback = <Pagination {...pages} page={1} totalPages={3} getPageHref="?page={page}" onPageChange={() => {}} />;
// @ts-expect-error Neither the number of pages nor whether another one follows.
export const withoutLength = <Pagination {...pages} />;
