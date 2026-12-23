// What a template ref gives and where its `focus()` goes (CONTRACT.md "Refs and focus"). Every exported component stands
// here either with the control that it focuses, or in the list of those that expose no `focus()`.
import { createApp, defineComponent, h, nextTick, onMounted, reactive, ref, type App, type Component, type VNode } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { focusErrorTarget } from '@hawiyah/core';
import * as library from '../src/index.js';
import { english } from '../../core/test/fixtures/common-texts.js';
import { reach } from '../../core/test/fixtures/reader-focus.js';

const H = library as unknown as Record<string, Component>;
const apps: App[] = [];
afterEach(() => { vi.restoreAllMocks(); apps.splice(0).forEach(app => app.unmount()); document.body.replaceChildren(); });
interface Handle { element?: HTMLElement | null; focus(options?: FocusOptions): void }
type Row = [component: string, props: Record<string, unknown>, target: string, element?: string, slots?: Record<string, (scope: { attrs: object }) => unknown>];
/** Mounts one component with a template ref, and moves the focus to it in the `onMounted` of the application on request. */
function mount([name, props, , , slots]: Row, given: Record<string, unknown> = {}, atOnce = false) {
  const container = document.createElement('div'), handle = ref<Handle>(), state = reactive({ props: { ...props, ...given } }); document.body.append(container);
  const Application = defineComponent({ setup: () => { onMounted(() => { if (atOnce) handle.value!.focus(); }); return () => [h('button', { type: 'button', id: 'before' }, 'x'), h(H[name]!, { ...state.props, ref: handle }, slots ?? (() => 'x'))]; } });
  const app = createApp({ render: (): VNode => h(H.HawiyahProvider!, { texts: english, locale: 'en-GB' }, () => h(Application)) }); apps.push(app); app.mount(container);
  return { find: (selector: string) => container.querySelector<HTMLElement>(`${selector.split(', ').map(part => `#before ~ * ${part}, #before ~ ${part}`).join(', ')}`)!, handle: () => handle.value!, set: async (next: Record<string, unknown>) => { state.props = { ...state.props, ...next }; await nextTick(); } };
}
const options = [{ value: 'a', label: 'First', disabled: true }, { value: 'b', label: 'Second' }, { value: 'c', label: 'Third' }];
const trigger = { trigger: ({ attrs }: { attrs: object }) => h('button', { type: 'button', ...attrs }, 'open'), default: () => 'x' };
/** The third value is where `focus()` goes, the fourth the `element` of the handle where the two differ. */
const controls: Row[] = [
  ['Button', {}, 'button'], ['IconButton', { label: 'x' }, 'button'], ['CopyButton', { label: 'x', text: '1' }, 'button'],
  ['Link', { href: '/' }, 'a'],
  ['Card', { title: 'x', href: '/' }, '.hw-card-link', 'article'], ['Card', { href: '/' }, '.hw-card-link', 'article'],
  ['CardRoot', {}, '.hw-card-link', 'article', { default: () => h(H.CardLink!, { href: '/' }, () => 'x') }], ['CardLink', { href: '/' }, 'a'],
  ['ServiceCard', { title: 'x', href: '/', actionLabel: 'x' }, '.hw-card-link', 'article'],
  ['TextField', { label: 'x' }, 'input'], ['Textarea', { label: 'x' }, 'textarea'], ['Select', { label: 'x', options }, 'select'],
  ['Checkbox', { label: 'x' }, 'input'], ['Radio', { label: 'x' }, 'input'], ['Switch', { label: 'x' }, 'input'],
  ['PasswordField', { label: 'x' }, 'input'], ['NumberField', { label: 'x' }, 'input'], ['IdentifierField', { label: 'x', format: 'iban', invalidMessage: 'i' }, 'input'],
  ['SearchField', { label: 'x', suggestions: ['one'], defaultValue: 'o' }, '[role=combobox]'], ['Combobox', { label: 'x', options, emptyMessage: 'e' }, '[role=combobox]'],
  ['TagInput', { label: 'x', defaultValue: ['one'] }, 'input:not([type=hidden])'], ['PinInput', { label: 'x' }, 'input'], ['Slider', { label: 'x' }, 'input'],
  ['FileUpload', { label: 'x' }, 'input'], ['FileDropzone', { label: 'x' }, 'input'],
  ['DatePicker', { label: 'x', invalidMessage: 'i' }, 'input[type=text]'], ['DateFields', { label: 'x', incompleteMessage: 'i', invalidMessage: 'i' }, 'input', 'fieldset'],
  ['RadioGroup', { label: 'x', options, defaultValue: 'c' }, 'input[value=c]', 'fieldset'], ['CheckboxGroup', { label: 'x', options, defaultValue: ['c'] }, 'input[value=b]', 'fieldset'],
  ['ToggleGroup', { label: 'x', options }, 'input[value=b]', 'fieldset'], ['ToggleGroup', { label: 'x', options, multiple: true, required: true }, 'button:nth-of-type(2)', 'fieldset'],
  ['Rating', { label: 'x', defaultValue: 3 }, 'input[value="3"]', 'fieldset'], ['RangeSlider', { label: 'x', lowerLabel: 'l', upperLabel: 'u' }, 'input[type=range]', 'fieldset'],
  ['MultiSelect', { label: 'x', options, emptyMessage: 'e' }, 'input[type=search], input[type=text]', 'fieldset'],
  ['Feedback', { label: 'x', successMessage: 's' }, '.hw-feedback-actions button', '.hw-feedback'],
  ['Calendar', { label: 'x', modelValue: '2026-03-15' }, '.hw-calendar-day[data-selected]', '.hw-calendar'],
  ['TreeView', { label: 'x', items: [{ id: 'a', label: 'A', children: [{ id: 'b', label: 'B' }] }], defaultExpanded: ['a'], modelValue: 'b' }, '[role=treeitem]:nth-child(2)', '[role=tree]'],
  ['Popover', { label: 'x' }, 'button', '.hw-popover', trigger], ['Menu', { label: 'x', items: [{ value: 'a', label: 'A' }] }, 'button', '.hw-menu', trigger],
];
/** Controls that have no `disabled`, or keep the focus while they are: a summary is where the reader learns of the state. */
const always: Row[] = [
  ['Tabs', { label: 'x', modelValue: 'c', items: options }, '[role=tab]:nth-child(3)', '.hw-tabs', { panel: () => 'x' }],
  ['Card', { title: 'x', expandLabel: 'more', collapseLabel: 'less', disabled: true }, 'button', 'article', { details: () => 'x' }],
  ['Card', { title: 'x', href: '/', disabled: true, disabledReason: 'why' }, '.hw-card-link', 'article'], ['Card', { tabindex: -1 }, 'article'],
  ['Collapsible', { label: 'x' }, 'summary', 'details'], ['FilterGroup', { label: 'x' }, 'summary', 'details'],
  ['PageHeader', { title: 'x', headingLevel: 3 }, 'h3', 'header'], ['ResultsView', { title: 'x', status: 'loading' }, 'h2', 'section'],
  ['ConfirmationPanel', { title: 'x' }, 'h1', '.hw-confirmation'], ['ErrorSummary', { title: 'x', autoFocus: false, items: [{ fieldId: 'a', message: 'm' }] }, '[role=group]'],
];
/** No `focus()`: the root element is `$el`, and the native dialog has its own rules for the first focus. */
const roots = ['Accordion', 'Alert', 'AppShell', 'AppliedFilters', 'AspectRatio', 'Avatar', 'AvatarGroup', 'Badge', 'Breadcrumb', 'ButtonGroup', 'CardBody', 'CardDescription', 'CardFooter', 'CardHeader', 'CardIcon', 'CardMedia', 'CardTitle', 'Carousel', 'Center', 'Chip', 'Columns', 'Container', 'ContentNavigation', 'CookieConsent', 'DataTable', 'DescriptionList', 'Dialog', 'Divider', 'Drawer', 'EmptyState', 'FeaturedIcon', 'Field', 'FileUploadList', 'FilterPanel', 'Grid', 'HawiyahProvider', 'Icon', 'Inline', 'InputGroup', 'Meter', 'MobileTopBar', 'NavigationDrawer', 'NotificationList', 'Pagination', 'PortalFooter', 'PortalHeader', 'PortalLayout', 'Progress', 'RatingDisplay', 'SecondaryNav', 'Section', 'ServiceDetails', 'SideNavigation', 'Sidebar', 'SiteVerification', 'Skeleton', 'Spacer', 'Spinner', 'Stack', 'Stat', 'StepProgress', 'Stepper', 'SummaryCard', 'SummaryList', 'Table', 'Timeline', 'ToastRegion', 'Tooltip'];

describe('Vue template refs and focus', () => {
  it('[VUE-FOCUS-01] names every exported component once', () => {
    const exported = Object.keys(library).filter(name => /^[A-Z]/.test(name));
    expect([...new Set([...controls, ...always].map(([component]) => component)), ...roots].sort()).toEqual(exported.sort());
  });
  it.each([...controls, ...always])('[VUE-FOCUS-02] %s: focus() reaches the control, also in onMounted of the application', async (...row) => {
    const [, , target, element = target] = row;
    const { find, handle } = mount(row); await nextTick();
    expect(handle().element).toBe(find(element));
    handle().focus({ preventScroll: true }); expect(document.activeElement).toBe(find(target));
    apps.splice(0).forEach(app => app.unmount()); expect(document.activeElement).toBe(document.body);
    const second = mount(row, {}, true); expect(document.activeElement).toBe(second.find(target));
  });
  it.each(controls)('[VUE-FOCUS-03] %s: a disabled control does not take the focus', async (...row) => {
    const { handle } = mount(row, { disabled: true }); await nextTick(); handle().focus();
    expect(document.activeElement).toBe(document.body);
  });
  it.each(controls.filter(([, , target]) => target === '[role=combobox]'))('[VUE-FOCUS-04] %s: focus() opens no list, the reader does', async (...row) => {
    const { find, handle } = mount(row), input = find(row[2]), before = document.getElementById('before')!, open = () => input.getAttribute('aria-expanded') === 'true';
    await nextTick(); handle().focus(); await nextTick(); expect(document.activeElement).toBe(input); expect(open()).toBe(false);
    before.focus(); await nextTick(); focusErrorTarget(input); await nextTick(); expect(document.activeElement).toBe(input); expect(open()).toBe(false);
    before.focus(); await nextTick(); reach(input); await nextTick(); expect(open()).toBe(true);
  });
  it('[VUE-FOCUS-05] follows the control when the state changes', async () => {
    const group = mount(['RadioGroup', { label: 'x', options, modelValue: 'b' }, 'input']); group.handle().focus(); expect(document.activeElement).toBe(group.find('input[value=b]'));
    await group.set({ modelValue: 'c' }); group.handle().focus(); expect(document.activeElement).toBe(group.find('input[value=c]'));
    apps.splice(0).forEach(app => app.unmount());
    const link = mount(['Link', { href: '/', disabled: true }, 'a']); link.handle().focus(); expect(document.activeElement).toBe(document.body);
    await link.set({ disabled: false }); link.handle().focus(); expect(document.activeElement).toBe(link.find('a'));
  });
  it('[VUE-FOCUS-06] the title of a page is focusable only while it has the focus', () => {
    const { find, handle } = mount(['PageHeader', { title: 'x' }, 'h1']), title = find('h1');
    expect(title.hasAttribute('tabindex')).toBe(false); handle().focus(); expect(document.activeElement).toBe(title); expect(title.getAttribute('tabindex')).toBe('-1');
    title.blur(); expect(title.hasAttribute('tabindex')).toBe(false);
  });
});
