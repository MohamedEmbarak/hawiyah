// Type fixture for react.rich-inputs.test.tsx. It is compiled, never run: every element marked
// with @ts-expect-error must be rejected by the compiler (an unused marker is itself an error),
// and every unmarked element must compile.
import type { Option } from '@hawiyah/core';
import { Combobox, FileDropzone, FileUploadList, InputGroup, MultiSelect, NumberField, PasswordField, PortalFooter, RangeSlider, Rating, SearchField, Select, Slider, Textarea, TextField, ToggleGroup } from '../src/index.js';
import type { FileUploadItem } from '../src/index.js';

const options = [{ value: 'a', label: 'A' }];
const comboTexts = { options, emptyMessage: 'None', getResultsMessage: (count: number) => `${count}` };
const multiTexts = { options, searchLabel: 'Filter', emptyMessage: 'None', getResultsMessage: (count: number) => `${count}` };
const rejectedMessage = (files: readonly File[]) => `${files.length} rejected`;
const files: FileUploadItem[] = [{ id: 'a', name: 'a.pdf', size: '2 KB', href: '/a.pdf', status: 'complete' }, { id: 'b', name: 'b.pdf', status: 'error', message: 'Too large', removable: false }];
const amount: number | null = null;
/** A record of the application, with a field of its own. */
interface Folder extends Option { count: number }
const folders: readonly Folder[] = [{ value: 'open', label: 'Open, 12', count: 12 }];
declare const editable: ((id: string) => void) | undefined;

export const accepted = <>
  <Combobox label="City" {...comboTexts} onQueryChange={query => query.trim()} />
  <FileDropzone label="Files" dropLabel="Drop" />
  <FileDropzone label="Files" maxSize={5} />
  <FileDropzone label="Files" dropLabel="Drop" maxSize={5} getRejectedMessage={rejectedMessage} onReject={files => files.length} readOnly />
  <MultiSelect label="Services" {...multiTexts} getSelectedMessage={count => `${count}`} />
  <MultiSelect aria-label="Services" {...multiTexts} />
  <MultiSelect label="Services" options={options} emptyMessage="None" getSelectedMessage="{count} selected" />
  <ToggleGroup label="View" options={options} hint="Hint" error="Error" required />
  <ToggleGroup aria-labelledby="view-heading" options={options} />
  <ToggleGroup label="Requests" options={folders} renderItem={(folder, index) => folder.count + index} onValueChange={(value, folder) => value === folder?.value && folder.count.toFixed()} clearLabel="Clear" clearedMessage="Cleared" requiredMessage="Choose one" orientation="vertical" fullWidth iconOnly />
  <ToggleGroup label="Requests" options={folders} multiple requiredMessage="Choose one" onValueChange={(values, chosen) => values.push(...chosen.map(folder => folder.count.toFixed()))} />
  <Rating label="Score" getRatingLabel="{value} of {max}" clearLabel="Clear" clearedMessage="Cleared" requiredMessage="Choose" />
  <Slider label="Distance" size="sm" /><RangeSlider label="Price" lowerLabel="From" upperLabel="To" size="sm" />
  <NumberField label="Seats" value={amount} onValueChange={(value: number | null) => value} onChange={event => event.currentTarget.value} incrementLabel="More" decrementLabel="Fewer" min={1} size="sm" variant="filled" />
  <NumberField label="Seats" defaultValue={null} />
  <TextField label="Name" size="lg" variant="filled" /><Textarea label="Notes" size="sm" variant="outline" /><Select label="City" size="lg" variant="filled"><option /></Select>
  <PasswordField label="Password" showLabel="Show" hideLabel="Hide" size="sm" variant="filled" /><SearchField label="Search" searchLabel="Search" clearLabel="Clear" size="lg" variant="filled" /><Combobox label="City" {...comboTexts} size="sm" variant="filled" />
  <FileUploadList label="Documents" files={files} />
  <FileUploadList label="Documents" files={files} onRemove={(id: string) => id} />
  <FileUploadList aria-label="Documents" files={files} onRemove={(id: string) => id} removeLabel="Remove" getRemoveLabel={name => name} onRetry={(id: string) => id} retryLabel="Try again" getRetryLabel={name => name} errorLabel="Failed" />
  <FileUploadList label="Documents" files={files} onRemove={editable} removeLabel="Remove" getRemoveLabel={name => name} onRetry={editable} retryLabel="Try again" getRetryLabel={name => name} />
  <InputGroup start="SAR" end=".00"><input aria-label="Amount" /></InputGroup>
  <PortalFooter externalLabel="new window" copyright="2026" />
</>;

export const rejected = <>
  {/* @ts-expect-error [RENAME-02] onInputChange was renamed onQueryChange */}
  <Combobox label="City" {...comboTexts} onInputChange={(query: string) => query} />
  {/* @ts-expect-error [TEXT-01] emptyMessage is required */}
  <MultiSelect label="Services" options={options} />
  {/* @ts-expect-error [NAME-04] a label, an aria-label or an aria-labelledby is required */}
  <ToggleGroup options={options} />
  {/* @ts-expect-error several choices are taken back one by one */}
  <ToggleGroup label="View" multiple options={options} clearLabel="Clear" />
  {/* @ts-expect-error a record of the application has no field "total" */}
  <ToggleGroup label="Requests" options={folders} renderItem={folder => folder.total} />
  {/* @ts-expect-error a slider has two sizes */}
  <Slider label="Distance" size="lg" />
  {/* @ts-expect-error [nf-type] a number, not the text of the input */}
  <NumberField label="Seats" value="3" />
  {/* @ts-expect-error [nf-type] a number, not the text of the input */}
  <NumberField label="Seats" defaultValue="" />
  {/* @ts-expect-error [field-size] the native size attribute is not offered */}
  <TextField label="Name" size={4} />
  {/* @ts-expect-error [field-size] the native size attribute is not offered */}
  <Select label="City" size={4} />
  {/* @ts-expect-error [field-size] the native size attribute is not offered */}
  <Combobox label="City" {...comboTexts} size={4} />
  {/* @ts-expect-error [ful-type] items was renamed files */}
  <FileUploadList label="Documents" files={files} items={files} />
  {/* @ts-expect-error [ful-type] each text is a prop of its own */}
  <FileUploadList label="Documents" files={files} labels={{ remove: 'Remove' }} />
  {/* @ts-expect-error [ful-type] the list needs a name */}
  <FileUploadList files={files} />
  {/* @ts-expect-error [footer-copyright] legal was renamed copyright */}
  <PortalFooter externalLabel="new window" legal="2026" />
</>;
