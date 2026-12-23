// Type fixture of hook-types.test.ts. It is compiled, never run: a line under @ts-expect-error has to be refused, and an
// unused marker is an error itself. Every other line has to compile.
import type { ConsentChoice, CopyResult, FeedbackValue, SortDirection, SummaryListActionEvent } from '../../src/index.js';
import { enhance, getController } from '../../src/index.js';
import type * as vanilla from '../../src/index.js';
import { emit } from '../../src/dom.js';

type Equal<Left, Right> = (<T>() => T extends Left ? 1 : 2) extends (<T>() => T extends Right ? 1 : 2) ? true : false;
function exactly<Result extends true>(result?: Result): void { void result; }
declare const element: HTMLElement;

// The example of the guide, without a cast.
const root = document.querySelector('[data-hw="accordion"]');
root?.addEventListener('hw:change', event => {
  console.info(event.detail);
});

// On an element of any type, and on the document, which finds the component by its target.
element.addEventListener('hw:change', event => {
  exactly<Equal<typeof event, vanilla.HwChangeEvent>>();
  exactly<Equal<typeof event.detail.open, boolean | undefined>>();
  if (typeof event.detail.value === 'string') event.detail.value.trim();
  // @ts-expect-error no controller has this key.
  void event.detail.valeu;
  // @ts-expect-error a key has the type of its option.
  const page: string | undefined = event.detail.page; void page;
});
document.addEventListener('hw:change', event => {
  const component = event.target as HTMLElement;
  if (component.dataset.hw === 'tabs') exactly<Equal<typeof detail.value, string>>();
  const detail = event.detail as vanilla.TabsChangeDetail;
  // @ts-expect-error no controller has this key.
  void event.detail.tab;
});

// A listener that knows its component names the detail, or the event as a whole. It cannot take that event as its own
// parameter: by its type, a listener receives the event of every component.
element.addEventListener('hw:change', event => {
  const { value } = event.detail as vanilla.TabsChangeDetail; exactly<Equal<typeof value, string>>();
  show(event as vanilla.HwChangeEvent<vanilla.PortalHeaderChangeDetail>);
});
const show = ({ detail }: vanilla.HwChangeEvent<vanilla.PortalHeaderChangeDetail>) => { exactly<Equal<typeof detail, { open: boolean }>>(); };
// @ts-expect-error the detail of a header is not the one of every component.
element.addEventListener('hw:change', show);
const log = (event: vanilla.HwChangeEvent) => { exactly<Equal<typeof event.detail.open, boolean | undefined>>(); };
element.addEventListener('hw:change', log); element.removeEventListener('hw:change', log);
// @ts-expect-error another event of the page keeps its own type.
element.addEventListener('click', event => event.detail.open);

// One key for each option of a controller. An event reports one of them, a data table both, a combobox its label too.
exactly<Equal<vanilla.AccordionChangeDetail, { expanded: string[] }>>();
exactly<Equal<vanilla.AppliedFiltersChangeDetail, { remove: string }>>();
exactly<Equal<vanilla.CalendarChangeDetail, { value: string } | { month: string } | { select: string } | { calendar: NonNullable<vanilla.CalendarOptions['calendar']> }>>();
exactly<Equal<vanilla.CarouselChangeDetail, { index: number }>>();
exactly<Equal<vanilla.CheckboxGroupChangeDetail, { value: string[] }>>();
exactly<Equal<vanilla.ComboboxChangeDetail, { value: string; label: string } | { open: boolean } | { query: string }>>();
exactly<Equal<vanilla.ConfirmDialogChangeDetail, { open: boolean } | { openChangeComplete: boolean } | { confirm: FormData }>>();
exactly<Equal<vanilla.ContentNavigationChangeDetail, { current: string }>>();
exactly<Equal<vanilla.CookieConsentChangeDetail, { consent: ConsentChoice } | { open: boolean }>>();
exactly<Equal<vanilla.CopyButtonChangeDetail, { copyResult: CopyResult }>>();
exactly<Equal<vanilla.DataTableChangeDetail, { sortKey: string; sortDirection: SortDirection }>>();
exactly<Equal<vanilla.DateFieldsChangeDetail, { value: string }>>();
exactly<Equal<vanilla.DatePickerChangeDetail, { value: string } | { calendar: NonNullable<vanilla.DatePickerOptions['calendar']> }>>();
exactly<Equal<vanilla.DialogChangeDetail, { open: boolean } | { closeRequest: vanilla.CloseRequest } | { openChangeComplete: boolean }>>();
exactly<Equal<vanilla.DrawerChangeDetail, vanilla.DialogChangeDetail>>();
exactly<Equal<vanilla.FeedbackChangeDetail, { value: FeedbackValue } | { feedback: FeedbackValue }>>();
exactly<Equal<vanilla.FileDropzoneChangeDetail, { files: File[] } | { reject: File[] }>>();
exactly<Equal<vanilla.FileUploadChangeDetail, { files: File[] }>>();
exactly<Equal<vanilla.FileUploadListChangeDetail, { remove: string } | { retry: string }>>();
exactly<Equal<vanilla.FilterPanelChangeDetail, { open: boolean } | { apply: FormData } | { clear: true }>>();
exactly<Equal<vanilla.IdentifierFieldChangeDetail, { value: string }>>();
exactly<Equal<vanilla.MenuChangeDetail, { action: string } | { open: boolean }>>();
exactly<Equal<vanilla.MultiSelectChangeDetail, { value: string[] }>>();
exactly<Equal<vanilla.NavigationDrawerChangeDetail, vanilla.DialogChangeDetail>>();
exactly<Equal<vanilla.NumberFieldChangeDetail, { value: number | null }>>();
exactly<Equal<vanilla.PaginationChangeDetail, { page: number }>>();
exactly<Equal<vanilla.PasswordFieldChangeDetail, { visible: boolean }>>();
exactly<Equal<vanilla.PinInputChangeDetail, { value: string } | { complete: string }>>();
exactly<Equal<vanilla.PopoverChangeDetail, { open: boolean } | { openChangeComplete: boolean }>>();
exactly<Equal<vanilla.PortalHeaderChangeDetail, { open: boolean }>>();
exactly<Equal<vanilla.RadioGroupChangeDetail, { value: string }>>();
exactly<Equal<vanilla.RangeSliderChangeDetail, { value: [number, number] }>>();
exactly<Equal<vanilla.RatingChangeDetail, { value: number }>>();
exactly<Equal<vanilla.ResultsViewChangeDetail, { sort: string } | { pageSize: number } | { retry: true }>>();
exactly<Equal<vanilla.SearchFieldChangeDetail, { value: string } | { search: string }>>();
exactly<Equal<vanilla.SummaryListChangeDetail, { action: SummaryListActionEvent }>>();
exactly<Equal<vanilla.TabsChangeDetail, { value: string }>>();
exactly<Equal<vanilla.TagInputChangeDetail, { value: string[] }>>();
exactly<Equal<vanilla.ToastRegionChangeDetail, { dismiss: string }>>();
exactly<Equal<vanilla.ToggleGroupChangeDetail, { value: string | string[] }>>();
exactly<Equal<vanilla.TreeViewChangeDetail, { value: string } | { expanded: string[] }>>();
const narrow = (detail: vanilla.ComboboxChangeDetail) => 'value' in detail ? detail.label : detail; void narrow;

// In the package: a controller sends what its options report, and nothing else.
emit<'Tabs'>(element, { value: 'data' });
// @ts-expect-error tabs have no option onOpenChange.
emit<'Tabs'>(element, { open: true });
// @ts-expect-error the value of tabs is a string.
emit<'Tabs'>(element, { value: 1 });
// @ts-expect-error a data table reports both states of its order.
emit<'DataTable'>(element, { sortKey: 'name' });
// @ts-expect-error a tooltip has no option to report.
emit<'Tooltip'>(element, { open: true });
// @ts-expect-error the controller is not named.
emit(element, { value: 'data' });

// The controllers by the name of the hook.
exactly<Equal<ReturnType<typeof getController<'tabs'>>, vanilla.TabsController | undefined>>();
getController(element, 'dialog')?.show();
getController(element, 'multi-select')?.value.join(', ');
// @ts-expect-error a tooltip has no value.
void getController(element, 'tooltip')?.value;
// @ts-expect-error there is no such hook.
getController(element, 'tab');

const release: () => void = enhance(document, { observe: true, onError: (error, { element: refused, name }) => { exactly<Equal<typeof error, unknown>>(); refused.focus(); name.toUpperCase(); } });
release();
// @ts-expect-error there is no such option.
enhance(document, { watch: true });
