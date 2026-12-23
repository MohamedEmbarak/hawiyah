import { expect, test, type Page } from '@playwright/test';
import { ADAPTERS, box, openCase, section, type Adapter } from './support';

// size-names: `md` is the name of the size that a component has without the prop (apps/fixture-host/src/cases/size-names.ts).

/** Takes the size away from each component of one adapter, or gives it another one, and names what then looks different. */
const changed = (page: Page, adapter: Adapter, size: string | null) => section(page, adapter).evaluate((root, next) => {
  const names = [...getComputedStyle(root)];
  // What a closed calendar or menu holds is not drawn, and its many days would make the comparison slow.
  const styles = (frame: Element) => [...frame.querySelectorAll('*')].filter((node) => node.checkVisibility()).flatMap((node) => ['', '::before', '::after'].flatMap((pseudo) => {
    const style = getComputedStyle(node, pseudo || undefined); return names.map((name) => ({ name: `${node.localName}${pseudo} ${name}`, value: style.getPropertyValue(name) }));
  }));
  return [...root.querySelectorAll('[data-look]:not([data-look^="chip-"])')].map((frame) => {
    const sized = [...frame.querySelectorAll('[data-size="md"]:not(.hw-icon)')], before = styles(frame);
    for (const node of sized) if (next === null) node.removeAttribute('data-size'); else node.setAttribute('data-size', next);
    const after = styles(frame);
    for (const node of sized) node.setAttribute('data-size', 'md');
    return { name: frame.getAttribute('data-look')!, sized: sized.length, different: before.flatMap(({ name, value }, index) => value === after[index]?.value ? [] : [`${name}: ${value}, now ${after[index]?.value}`]).slice(0, 5) };
  });
}, size);

for (const adapter of ADAPTERS) {
  test(`[size-md] ${adapter}: size="md" is written and looks like no size at all`, async ({ page }) => {
    await openCase(page, 'size-names', { adapters: [adapter] });
    // A value that is on its way to another one still has its first value, which would hide a difference.
    await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; animation: none !important; }' });
    const none = await changed(page, adapter, null);
    expect(none).toHaveLength(adapter === 'vanilla' ? 4 : 18);
    for (const { name, sized, different } of none) expect([name, sized > 0, different]).toEqual([name, true, []]);
    // The comparison would hold for a component that ignores its size, so another size has to change each of them.
    for (const { name, different } of await changed(page, adapter, 'sm')) expect(different, name).not.toEqual([]);
  });

  if (adapter !== 'vanilla') test(`[size-density] ${adapter}: a chip follows the density in every size`, async ({ page }) => {
    await openCase(page, 'size-names', { adapters: [adapter] });
    const heights = async (density: string) => Promise.all(['none', 'sm', 'md', 'lg'].map(async (size) => (await box(section(page, adapter).locator(`[data-look="chip-${density}-${size}"] .hw-chip`))).height));
    const comfortable = await heights('comfortable'), compact = await heights('compact');
    expect(comfortable).toEqual([32, 28, 32, 40]);
    expect(await heights('mobile')).toEqual(comfortable);
    // The text of 12 px with its line and its padding is the lower limit.
    expect(compact[3]).toBe(32);
    for (const height of compact.slice(0, 3)) { expect(height).toBeGreaterThanOrEqual(24); expect(height).toBeLessThan(28); }
  });
}
