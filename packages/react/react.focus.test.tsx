// What a ref gives and where its `focus()` goes (CONTRACT.md "Refs and focus"). Every exported component stands here
// either with the control that it focuses, or in the list of those whose ref is their root element and nothing more.
import { act, createRef } from 'react';
import type { ReactNode, Ref } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { focusErrorTarget, resetTextWarnings } from '@hawiyah/core';
import * as H from './src/index.js';
import { english } from '../core/test/fixtures/common-texts.js';
import { reach } from '../core/test/fixtures/reader-focus.js';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement; let root: Root;
beforeEach(() => { resetTextWarnings(); container = document.createElement('div'); document.body.append(container); root = createRoot(container); });
afterEach(async () => { await act(async () => root.unmount()); container.remove(); vi.restoreAllMocks(); });
const render = (node: ReactNode) => act(async () => root.render(<H.HawiyahProvider texts={english} locale="en-GB">{node}</H.HawiyahProvider>));
const find = (selector: string) => container.querySelector<HTMLElement>(selector)!;

type Handle = HTMLElement & { element?: HTMLElement | null };
type Row = [component: string, node: (props: { ref?: Ref<never>; disabled?: boolean }) => ReactNode, target: string, element?: string];
const options = [{ value: 'a', label: 'First', disabled: true }, { value: 'b', label: 'Second' }, { value: 'c', label: 'Third' }];
const branch = [{ id: 'a', label: 'A', children: [{ id: 'b', label: 'B' }] }];
/** The third value is where `focus()` goes, the fourth the element of the ref where the two differ. */
const controls: Row[] = [
  ['Button', props => <H.Button {...props}>x</H.Button>, 'button'],
  ['IconButton', props => <H.IconButton {...props} label="x">x</H.IconButton>, 'button'],
  ['CopyButton', props => <H.CopyButton {...props} label="x" text="1" />, 'button'],
  ['Link', props => <H.Link {...props} href="/">x</H.Link>, 'a'],
  ['Card', props => <H.Card {...props} title="x" href="/">x</H.Card>, '.hw-card-link', 'article'],
  ['Card', props => <H.Card {...props} href="/">x</H.Card>, '.hw-card-link', 'article'],
  ['CardRoot', props => <H.CardRoot {...props}><H.CardLink href="/">x</H.CardLink></H.CardRoot>, '.hw-card-link', 'article'],
  ['CardLink', props => <H.CardLink {...props} href="/">x</H.CardLink>, 'a'],
  ['ServiceCard', props => <H.ServiceCard {...props} title="x" href="/" actionLabel="x" />, '.hw-card-link', 'article'],
  ['TextField', props => <H.TextField {...props} label="x" />, 'input'],
  ['Textarea', props => <H.Textarea {...props} label="x" />, 'textarea'],
  ['Select', props => <H.Select {...props} label="x" options={options} />, 'select'],
  ['Checkbox', props => <H.Checkbox {...props} label="x" />, 'input'],
  ['Radio', props => <H.Radio {...props} label="x" />, 'input'],
  ['Switch', props => <H.Switch {...props} label="x" />, 'input'],
  ['PasswordField', props => <H.PasswordField {...props} label="x" />, 'input'],
  ['NumberField', props => <H.NumberField {...props} label="x" />, 'input'],
  ['IdentifierField', props => <H.IdentifierField {...props} label="x" format="iban" invalidMessage="i" />, 'input'],
  ['SearchField', props => <H.SearchField {...props} label="x" suggestions={['one']} defaultValue="o" />, '[role=combobox]'],
  ['Combobox', props => <H.Combobox {...props} label="x" options={options} emptyMessage="e" />, '[role=combobox]'],
  ['TagInput', props => <H.TagInput {...props} label="x" defaultValue={['one']} />, 'input:not([type=hidden])'],
  ['PinInput', props => <H.PinInput {...props} label="x" />, 'input'],
  ['Slider', props => <H.Slider {...props} label="x" />, 'input'],
  ['FileUpload', props => <H.FileUpload {...props} label="x" />, 'input'],
  ['FileDropzone', props => <H.FileDropzone {...props} label="x" />, 'input'],
  ['DatePicker', props => <H.DatePicker {...props} label="x" invalidMessage="i" />, 'input[type=text]'],
  ['DateFields', props => <H.DateFields {...props} label="x" incompleteMessage="i" invalidMessage="i" />, 'input', 'fieldset'],
  ['RadioGroup', props => <H.RadioGroup {...props} label="x" options={options} defaultValue="c" />, 'input[value=c]', 'fieldset'],
  ['CheckboxGroup', props => <H.CheckboxGroup {...props} label="x" options={options} defaultValue={['c']} />, 'input[value=b]', 'fieldset'],
  ['ToggleGroup', props => <H.ToggleGroup {...props} label="x" options={options} />, 'input[value=b]', 'fieldset'],
  ['ToggleGroup', props => <H.ToggleGroup {...props} label="x" options={options} multiple required />, 'button:nth-of-type(2)', 'fieldset'],
  ['Rating', props => <H.Rating {...props} label="x" defaultValue={3} />, 'input[value="3"]', 'fieldset'],
  ['RangeSlider', props => <H.RangeSlider {...props} label="x" lowerLabel="l" upperLabel="u" />, 'input[type=range]', 'fieldset'],
  ['MultiSelect', props => <H.MultiSelect {...props} label="x" options={options} emptyMessage="e" />, 'input[type=search], input[type=text]', 'fieldset'],
  ['Feedback', props => <H.Feedback {...props} label="x" successMessage="s" />, '.hw-feedback-actions button', '.hw-feedback'],
  ['Calendar', props => <H.Calendar {...props as object} label="x" value="2026-03-15" />, '[data-date="2026-03-15"]', '.hw-calendar'],
  ['TreeView', props => <H.TreeView {...props} label="x" items={branch} defaultExpanded={['a']} value="b" />, '[role=treeitem]:nth-child(2)', '[role=tree]'],
  ['Popover', props => <H.Popover {...props} label="x" trigger={<button type="button">open</button>}>x</H.Popover>, 'button', '.hw-popover'],
  ['Menu', props => <H.Menu {...props} label="x" items={[{ value: 'a', label: 'A' }]} trigger={<button type="button">open</button>} />, 'button', '.hw-menu'],
];
/** Controls that have no `disabled`, or keep the focus while they are: a summary is where the reader learns of the state. */
const always: Row[] = [
  ['Tabs', props => <H.Tabs {...props as object} label="x" value="c" items={options.map(option => ({ ...option, content: 'x' }))} />, '[role=tab]:nth-child(3)', '.hw-tabs'],
  ['Collapsible', props => <H.Collapsible {...props} label="x">x</H.Collapsible>, 'summary', 'details'],
  ['Card', props => <H.Card {...props} title="x" details="x" expandLabel="more" collapseLabel="less" disabled />, 'button', 'article'],
  ['Card', props => <H.Card {...props} title="x" href="/" disabled disabledReason="why" />, '.hw-card-link', 'article'],
  ['Card', props => <H.Card {...props} tabIndex={-1}>x</H.Card>, 'article'],
  ['FilterGroup', ({ ref }) => <H.FilterGroup ref={ref} label="x">x</H.FilterGroup>, 'summary', 'details'],
  ['PageHeader', ({ ref }) => <H.PageHeader ref={ref} title="x" headingLevel={3} />, 'h3', 'header'],
  ['ResultsView', ({ ref }) => <H.ResultsView ref={ref} title="x" status="loading">x</H.ResultsView>, 'h2', 'section'],
  ['ConfirmationPanel', ({ ref }) => <H.ConfirmationPanel ref={ref} title="x" />, 'h1', '.hw-confirmation'],
  ['ErrorSummary', ({ ref }) => <H.ErrorSummary ref={ref} title="x" autoFocus={false} items={[{ fieldId: 'a', message: 'm' }]} />, '[role=group]'],
];
/** The ref is the root element, or the native dialog, which has its own rules for the first focus. */
const roots = ['Accordion', 'Alert', 'AppShell', 'AppliedFilters', 'AspectRatio', 'Avatar', 'AvatarGroup', 'Badge', 'Breadcrumb', 'ButtonGroup', 'CardBody', 'CardDescription', 'CardFooter', 'CardHeader', 'CardIcon', 'CardMedia', 'CardTitle', 'Carousel', 'Center', 'Chip', 'Columns', 'Container', 'ContentNavigation', 'CookieConsent', 'DataTable', 'DescriptionList', 'Dialog', 'Divider', 'Drawer', 'EmptyState', 'FeaturedIcon', 'Field', 'FileUploadList', 'FilterPanel', 'Grid', 'HawiyahProvider', 'Icon', 'Inline', 'InputGroup', 'Meter', 'MobileTopBar', 'NavigationDrawer', 'NotificationList', 'Pagination', 'PortalFooter', 'PortalHeader', 'PortalLayout', 'Progress', 'RatingDisplay', 'SecondaryNav', 'Section', 'ServiceDetails', 'SideNavigation', 'Sidebar', 'SiteVerification', 'Skeleton', 'Spacer', 'Spinner', 'Stack', 'Stat', 'StepProgress', 'Stepper', 'SummaryCard', 'SummaryList', 'Table', 'Timeline', 'ToastRegion', 'Tooltip'];

describe('React refs and focus', () => {
  it('[REACT-FOCUS-01] names every exported component once', () => {
    const exported = Object.keys(H).filter(name => /^[A-Z]/.test(name));
    expect([...new Set([...controls, ...always].map(([component]) => component)), ...roots].sort()).toEqual(exported.sort());
  });
  it.each([...controls, ...always])('[REACT-FOCUS-02] %s: focus() of the ref reaches the control, also while the ref is being filled', async (_component, node, target, element = target) => {
    const ref = createRef<Handle>();
    await render(node({ ref: ref as never }));
    expect(ref.current!.element ?? ref.current).toBe(find(element));
    await act(async () => ref.current!.focus({ preventScroll: true })); expect(document.activeElement).toBe(find(target));
    (document.activeElement as HTMLElement).blur();
    await render(null);
    await render(node({ ref: ((handle: Handle | null) => { handle?.focus(); }) as never })); expect(document.activeElement).toBe(find(target));
  });
  it.each(controls)('[REACT-FOCUS-03] %s: a disabled control does not take the focus', async (_component, node) => {
    const ref = createRef<Handle>();
    await render(node({ ref: ref as never, disabled: true })); await act(async () => ref.current!.focus());
    expect(document.activeElement).toBe(document.body);
  });
  it.each(controls.filter(([, , target]) => target === '[role=combobox]'))('[REACT-FOCUS-04] %s: focus() opens no list, the reader does', async (_component, node, target) => {
    const ref = createRef<Handle>(), input = () => find(target), open = () => input().getAttribute('aria-expanded') === 'true';
    await render(<><button type="button">before</button>{node({ ref: ref as never })}</>);
    await act(async () => ref.current!.focus()); expect(document.activeElement).toBe(input()); expect(open()).toBe(false);
    await act(async () => { find('button').focus(); }); await act(async () => { focusErrorTarget(input()); }); expect(document.activeElement).toBe(input()); expect(open()).toBe(false);
    await act(async () => { find('button').focus(); }); await act(async () => reach(input())); expect(open()).toBe(true);
  });
  it('[REACT-FOCUS-05] follows the control when the state changes', async () => {
    const ref = createRef<HTMLFieldSetElement>(), group = (value: string, disabled = false) => <H.RadioGroup ref={ref} label="x" options={options} value={value} disabled={disabled} />;
    await render(group('b')); ref.current!.focus(); expect(document.activeElement).toBe(find('input[value=b]'));
    await render(group('c')); ref.current!.focus(); expect(document.activeElement).toBe(find('input[value=c]'));
    const link = createRef<HTMLAnchorElement>(), anchor = (disabled: boolean) => <H.Link ref={link} href="/" disabled={disabled}>x</H.Link>;
    await render(anchor(true)); link.current!.focus(); expect(document.activeElement).toBe(document.body);
    await render(anchor(false)); link.current!.focus(); expect(document.activeElement).toBe(link.current);
  });
  it('[REACT-FOCUS-06] a ref that changes keeps the method, and the title of a page is focusable only while it has the focus', async () => {
    const first = createRef<HTMLElement>(), second = createRef<HTMLElement>();
    await render(<H.PageHeader ref={first} title="x" />); await render(<H.PageHeader ref={second} title="x" />);
    expect(first.current).toBeNull(); expect(find('h1').hasAttribute('tabindex')).toBe(false);
    second.current!.focus(); expect(document.activeElement).toBe(find('h1')); expect(find('h1').getAttribute('tabindex')).toBe('-1');
    find('h1').blur(); expect(find('h1').hasAttribute('tabindex')).toBe(false);
  });
});
