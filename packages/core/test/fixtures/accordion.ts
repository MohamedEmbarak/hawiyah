// The four adapters render the same accordion, so their tests run the same cases: each one mounts it in its own way.
import { expect, it } from 'vitest';

export interface AccordionItem { value: string; title: string; content: string; open?: boolean; disabled?: boolean }
export interface AccordionProps { items?: AccordionItem[]; exclusive?: boolean; disabled?: boolean; expanded?: string[] }
export interface AccordionView {
  root: HTMLElement;
  /** The states that the component reported, in their order. */
  changes: string[][];
  /** Does something as the reader or the browser would, and waits until the adapter has answered. */
  act(run: () => void): Promise<void>;
  /** What the application does later. In vanilla it calls the controller, which reports, and writes the attributes. */
  update(props: AccordionProps): Promise<void>;
}
export type MountAccordion = (props: AccordionProps) => Promise<AccordionView>;

export const accordionItems: AccordionItem[] = [
  { value: 'fees', title: 'Fees', content: 'No fee is charged.' },
  { value: 'time', title: 'Processing time', content: 'Three working days.' },
  { value: 'docs', title: 'Documents', content: 'A current licence.' },
];
const changed = (changes: Record<string, Partial<AccordionItem>>) => accordionItems.map(item => ({ ...item, ...changes[item.value] }));
const parts = ({ root }: AccordionView) => ({ details: [...root.querySelectorAll('details')], titles: [...root.querySelectorAll('summary')], contents: [...root.querySelectorAll<HTMLElement>('.hw-accordion-content')] });
const open = (view: AccordionView) => parts(view).details.filter(details => details.open).map(details => details.querySelector('summary')!.textContent);
/** What the browser does when it opens or closes an item by itself. */
const toggle = (details: HTMLDetailsElement, to: boolean) => { details.open = to; details.dispatchEvent(new Event('toggle')); };

export function accordionCases(mount: MountAccordion): void {
  it('[acc-disabled] the title of a disabled item takes the focus and says that it is unavailable; a press and a toggle by the browser change and report nothing', async () => {
    const view = await mount({ items: changed({ fees: { disabled: true }, time: { disabled: true, open: true } }) }); const { details, titles } = parts(view);
    expect(titles.map(title => title.getAttribute('aria-disabled'))).toEqual(['true', 'true', null]); expect(titles.map(title => title.hasAttribute('tabindex'))).toEqual([false, false, false]);
    titles[0]!.focus(); expect(document.activeElement).toBe(titles[0]);
    for (const title of titles.slice(0, 2)) await view.act(() => title.click());
    await view.act(() => toggle(details[0]!, true)); await view.act(() => toggle(details[1]!, false));
    expect(open(view)).toEqual(['Processing time']); expect(view.changes).toEqual([]); expect(document.activeElement).toBe(titles[0]);
    await view.act(() => titles[2]!.click()); expect(open(view)).toEqual(['Processing time', 'Documents']); expect(view.changes).toEqual([['time', 'docs']]);
  });

  it('[acc-disabled] the application opens and closes a disabled item', async () => {
    const view = await mount({ items: changed({ fees: { disabled: true } }), expanded: [] }); const { titles, contents } = parts(view);
    expect(contents[0]!.hasAttribute('inert')).toBe(true);
    await view.update({ expanded: ['fees'] }); expect(open(view)).toEqual(['Fees']); expect(contents[0]!.hasAttribute('inert')).toBe(false);
    view.changes.length = 0; await view.act(() => titles[0]!.click()); expect(open(view)).toEqual(['Fees']); expect(view.changes).toEqual([]);
    await view.update({ expanded: [] }); expect(open(view)).toEqual([]); expect(contents[0]!.hasAttribute('inert')).toBe(true);
  });

  it('[acc-disabled] a disabled item of an exclusive accordion closes when another one opens', async () => {
    const view = await mount({ exclusive: true, items: changed({ fees: { disabled: true, open: true } }) }); expect(open(view)).toEqual(['Fees']);
    await view.act(() => parts(view).titles[1]!.click()); expect(open(view)).toEqual(['Processing time']); expect(view.changes).toEqual([['time']]);
  });

  it('[acc-disabled] an accordion that is disabled holds every item, and lets them go again', async () => {
    const view = await mount({ disabled: true }); const { titles } = parts(view);
    expect(titles.map(title => title.getAttribute('aria-disabled'))).toEqual(['true', 'true', 'true']);
    for (const title of titles) await view.act(() => title.click()); expect(open(view)).toEqual([]);
    await view.update({ disabled: false }); expect(titles.map(title => title.hasAttribute('aria-disabled'))).toEqual([false, false, false]);
    await view.act(() => titles[0]!.click()); expect(open(view)).toEqual(['Fees']); expect(view.changes).toEqual([['fees']]);
  });
}
