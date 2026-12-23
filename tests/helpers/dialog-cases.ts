// What a dialog does in the four adapters. Each adapter mounts it in its own way and runs the same cases, so a difference
// between two of them fails here. Core createModal has the finer cases in packages/core/test/modal.test.ts.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetTextWarnings, toneIcons, type IconName } from '../../packages/core/dist/index.js';
import { giveBox } from '../../packages/core/test/fixtures/layout';
import { stubNativeDialog } from './native-dialog';
import { giveSize, swipe } from './swipe';

export type DialogKind = 'Dialog' | 'Drawer' | 'NavigationDrawer' | 'DialogRoot' | 'DrawerRoot';
/** The inputs of the look. `variant` and `placement` belong to a dialog, `side` and `surface` to a drawer. */
export interface DialogLook {
  size?: 'sm' | 'md' | 'lg' | 'full'; tone?: keyof typeof toneIcons; icon?: IconName | false;
  variant?: 'default' | 'notification'; placement?: 'center' | 'top'; side?: 'start' | 'end' | 'bottom'; narrowLayout?: 'sheet' | 'full'; surface?: 'default' | 'muted';
}
export interface DialogOptions {
  /** The application changes the state. */
  open?: boolean;
  closeOnBackdrop?: boolean; closeOnEscape?: boolean; showCloseButton?: boolean;
  initialFocus?: 'title' | (() => HTMLElement | null); finalFocus?: () => HTMLElement | null;
  /** Whether the application refuses every close request. */
  refuse?: boolean;
  /** Whether the application keeps its state when the dialog asks for another one. React and Vue have it. */
  hold?: boolean;
  title?: boolean; description?: boolean;
  /** Whether the dialog holds something of the application (default true). */
  content?: boolean;
  look?: DialogLook;
}
/**
 * The page of a case. `#opener` opens the dialog "Files", described by "Add the files.", with the close button "Close". It
 * holds `#file`, a file input; `#inside`, a button; `#ask`, which opens a second dialog inside it; and in the footer `#done`,
 * with which the application closes the dialog. A navigation drawer has all of it in the footer. `#next` stands behind the dialog.
 */
export interface MountedDialog {
  /** What the application heard, in order: `request:<reason>`, `open:<state>`, `complete:<state>`, `inner:<state>`. */
  log: string[];
  update(options: DialogOptions): Promise<void>;
  /** What the reader or the browser does, with everything that follows from it. */
  run(action: () => unknown): Promise<void>;
  unmount(): Promise<void>;
}
export type MountDialog = (kind: DialogKind, options: DialogOptions) => Promise<MountedDialog>;

export const at = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const outer = () => document.querySelector<HTMLDialogElement>('dialog')!, inner = () => document.querySelector<HTMLDialogElement>('dialog dialog')!;
const closeButton = () => outer().querySelector<HTMLButtonElement>(':scope > .hw-dialog-header > button')!;
const press = (target: EventTarget) => { const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true, composed: true }); target.dispatchEvent(event); return event; };
/** A press that begins and ends beside the dialog. */
const pressBeside = () => {
  const dialog = outer(); giveBox(dialog, { left: 100, top: 100, width: 200, height: 200 });
  for (const type of ['pointerdown', 'click']) dialog.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, clientX: 20, clientY: 20, button: 0 }));
};
/** A finger that pushes the panel over the edge that the stylesheet names. */
const pushAway = () => { const dialog = outer(); dialog.style.setProperty('--_hw-swipe-edge', 'end'); giveSize(dialog, 200); swipe(dialog.querySelector('h2')!, 120, 0); };
/** Every way out that a reader has. A `cancel` event alone is the Back gesture of a phone. */
const ways: ReadonlyArray<readonly [reason: string, use: () => unknown]> = [
  ['escape', () => press(at('inside'))], ['escape', () => outer().dispatchEvent(new Event('cancel', { cancelable: true }))], ['backdrop', pressBeside], ['close-button', () => closeButton().click()], ['swipe', pushAway],
];

/** The markup of a packaged dialog without content. Ids are named after what they belong to. */
export const DIALOG_MARKUP = (attributes: string, className = 'hw-dialog') => `<dialog aria-describedby="description" aria-labelledby="title" class="${className}"${attributes}><header class="hw-dialog-header"><h2 id="title">Files</h2><button aria-label="Close" class="hw-button" data-size="md" data-variant="ghost" type="button"><span aria-hidden="true" class="hw-icon" data-icon="cancel-01" data-size="md"></span></button></header><div class="hw-dialog-body"><p id="description">Add the files.</p></div></dialog>`;
/** The markup as it stands in the contract: attributes in the order of their names, without the marks of a framework or for a
 * controller, and an Angular host written as the element that it stands for. */
export function markup(element: Element): string {
  const ids = new Map([...element.querySelectorAll('header [id], p[id]')].map(part => [part.id, part.localName === 'p' ? 'description' : 'title']));
  const write = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent!;
    if (node.nodeType !== Node.ELEMENT_NODE) return '';
    const part = node as Element, name = part.localName.startsWith('hw-') ? 'span' : part.localName;
    // Angular always renders the footer, which the style sheet hides while it is empty.
    if (name === 'footer' && !part.childElementCount) return '';
    // A static input stays on an Angular host as an attribute.
    const attributes = [...part.attributes].filter(attribute => !/^(?:_?ng|hw|data-hw-)/.test(attribute.name) && !(name !== part.localName && attribute.name === 'size')).map(attribute => ` ${attribute.name}="${attribute.name === 'class' ? [...part.classList].sort().join(' ') : ['id', 'aria-labelledby', 'aria-describedby'].includes(attribute.name) ? ids.get(attribute.value) ?? attribute.value : attribute.value}"`).sort().join('');
    return `<${name}${attributes}>${[...part.childNodes].map(write).join('')}${name === 'input' ? '' : `</${name}>`}`;
  };
  return write(element);
}

/** What a page of the server says about a dialog in the middle and a drawer: the look, so that the first paint has it. An open
 * dialog waits for the script, because the attribute `open` would show it without a modal. */
export function expectServerLook(html: string): void {
  const look = [...html.matchAll(/<dialog\b([^>]*)>/g)].map(([, attributes]) => [...attributes!.matchAll(/\s(open|data-[\w-]+)(?:="([^"]*)")?/g)].map(([, name, value]) => `${name}=${value}`).sort());
  expect(look).toEqual([['data-narrow-layout=sheet', 'data-placement=top', 'data-size=lg'], ['data-side=bottom', 'data-size=full', 'data-surface=muted']]);
}

export function dialogCases(adapter: string, kinds: readonly DialogKind[], mount: MountDialog): void {
  const mounted: MountedDialog[] = [];
  const start = async (kind: DialogKind, options: DialogOptions = {}) => { const page = await mount(kind, options); mounted.push(page); return page; };
  /** The state is set, everything has been reported, and the notes begin anew. */
  const opened = async (page: MountedDialog) => { if (!outer().open) await page.run(() => at('opener').click()); expect(outer().open).toBe(true); page.log.length = 0; };
  let warnings: string[];
  beforeEach(() => { stubNativeDialog(); warnings = []; vi.spyOn(console, 'warn').mockImplementation((message: string) => { warnings.push(message); }); });
  afterEach(async () => { for (const page of mounted.splice(0)) await page.unmount(); vi.restoreAllMocks(); resetTextWarnings(); document.body.replaceChildren(); });

  describe.each(kinds)(`${adapter} %s`, kind => {
    const own = kind.endsWith('Root');
    it('[DIALOG-CANCEL-01] a cancel event of a file input inside does not close it', async () => {
      const page = await start(kind); await opened(page); at('file').focus();
      await page.run(() => at('file').dispatchEvent(new Event('cancel', { bubbles: true })));
      expect(outer().open).toBe(true); expect(page.log).toEqual([]); expect(document.activeElement).toBe(at('file'));
    });
    it('[DIALOG-CANCEL-02] Escape in a dialog inside it closes that one alone, and the next Escape this one', async () => {
      const page = await start(kind); await opened(page);
      at('ask').focus(); await page.run(() => at('ask').click()); expect(inner().open).toBe(true); expect(page.log).toEqual(['inner:true']);
      await page.run(() => press(inner().querySelector('button')!)); expect(inner().open).toBe(false); expect(outer().open).toBe(true); expect(page.log).toEqual(['inner:true', 'inner:false']); expect(document.activeElement).toBe(at('ask'));
      page.log.length = 0; await page.run(() => press(at('ask'))); expect(outer().open).toBe(false); expect(page.log).toEqual(['request:escape', 'open:false', 'complete:false']);
    });
    it('[DIALOG-LOCK-01] the page behind it does not scroll until the last dialog has closed, or the dialog has gone', async () => {
      const locked = () => document.documentElement.hasAttribute('data-hw-scroll-locked');
      const page = await start(kind); expect(locked()).toBe(false); await opened(page); expect(locked()).toBe(true); expect(outer().hasAttribute('data-hw-covered')).toBe(false);
      await page.run(() => at('ask').click()); expect(outer().hasAttribute('data-hw-covered')).toBe(true); expect(inner().hasAttribute('data-hw-covered')).toBe(false);
      await page.run(() => press(inner().querySelector('button')!)); expect(locked()).toBe(true); expect(outer().hasAttribute('data-hw-covered')).toBe(false);
      await page.run(() => at('done').click()); expect(locked()).toBe(false);
      await opened(page); await page.unmount(); mounted.length = 0; expect(locked()).toBe(false);
    });
    it('[DIALOG-REQUEST-01] every way out asks first: a refused request changes nothing, and after an accepted one come the state, the focus and the end of the movement', async () => {
      const page = await start(kind, { refuse: true }); await opened(page); at('opener').addEventListener('focus', () => page.log.push('focus'));
      for (const [reason, use] of ways) { at('inside').focus(); await page.run(use); expect(page.log.splice(0)).toEqual([`request:${reason}`]); expect(outer().open).toBe(true); expect(document.activeElement).toBe(at('inside')); }
      await page.update({ refuse: false });
      for (const [reason, use] of ways) {
        await opened(page); page.log.length = 0;
        // A cancel event that nobody refuses is left to the browser in two adapters.
        await page.run(() => { use(); if (outer().open && reason === 'escape') outer().close(); });
        expect(page.log).toEqual([`request:${reason}`, 'open:false', 'focus', 'complete:false']); expect(outer().open).toBe(false);
      }
    });
    it('[DIALOG-REQUEST-02] the application is not asked when it closes the dialog itself', async () => {
      const page = await start(kind); const requests = () => page.log.filter(entry => entry.startsWith('request'));
      await opened(page); await page.run(() => at('done').click()); expect(outer().open).toBe(false); expect(page.log).toEqual(['open:false', 'complete:false']);
      await page.update({ open: true }); expect(outer().open).toBe(true); await page.update({ open: false }); expect(outer().open).toBe(false); expect(requests()).toEqual([]);
      // A form with method="dialog": the browser closes the dialog, and says so once.
      await opened(page); await page.run(() => outer().close('saved')); expect(page.log).toEqual(['open:false', 'complete:false']);
    });
    it('[DIALOG-WAYS-01] a way out that is off does nothing and asks nothing', async () => {
      const page = await start(kind, { closeOnEscape: false, closeOnBackdrop: false }); await opened(page); expect(outer().getAttribute('closedby')).toBe('none');
      let key!: KeyboardEvent; const cancel = new Event('cancel', { cancelable: true });
      await page.run(() => { key = press(at('inside')); outer().dispatchEvent(cancel); pressBeside(); pushAway(); });
      expect(key.defaultPrevented).toBe(true); expect(cancel.defaultPrevented).toBe(true); expect(outer().open).toBe(true); expect(page.log).toEqual([]);
      if (adapter !== 'vanilla') { await page.update({ closeOnEscape: true }); expect(outer().hasAttribute('closedby')).toBe(false); await page.run(() => press(at('inside'))); expect(outer().open).toBe(false); }
    });
    if (adapter !== 'vanilla' && !own) it('[DIALOG-WAYS-02] the header has no close button when it is off, and nobody asks for its name', async () => {
      const page = await start(kind, { showCloseButton: false }); await opened(page); expect(closeButton()).toBeNull(); expect(outer().querySelector('.hw-dialog-header')!.textContent).toBe('Files'); expect(warnings).toEqual([]);
    });
    it('[DIALOG-FOCUS-01] the first focus goes to the title or to what the application names, and afterwards to what it names then', async () => {
      const page = await start(kind, { initialFocus: 'title' }); await opened(page); expect(document.activeElement!.textContent).toBe('Files'); await page.run(() => at('done').click()); expect(document.activeElement).toBe(at('opener'));
      await page.unmount(); mounted.length = 0; document.body.replaceChildren();
      const other = await start(kind, { initialFocus: () => at('inside'), finalFocus: () => at('next') }); await opened(other); expect(document.activeElement).toBe(at('inside')); await other.run(() => at('done').click()); expect(document.activeElement).toBe(at('next'));
    });
    it('[DIALOG-TRIGGER-01] the button that opens it says that a dialog opens, and takes the focus back without having had it', async () => {
      const page = await start(kind); expect(at('opener').getAttribute('aria-haspopup')).toBe('dialog'); expect(at('opener').hasAttribute('aria-expanded')).toBe(false);
      await opened(page); await page.run(() => press(at('inside'))); expect(document.activeElement).toBe(at('opener'));
      // An assistive technology presses the button while the focus stays in another control.
      at('next').focus(); await opened(page); await page.run(() => press(at('inside'))); expect(document.activeElement).toBe(at('opener'));
    });
    if (adapter === 'React' || adapter === 'Vue') it('[DIALOG-TRIGGER-02] a button whose opening the application did not accept gives way to the one that is pressed later', async () => {
      const page = await start(kind, { hold: true }); await page.run(() => at('opener').click()); expect(outer().open).toBe(false); expect(page.log).toEqual(['open:true']);
      at('next').focus(); await page.run(() => at('next').click()); await page.update({ hold: false, open: true }); expect(outer().open).toBe(true);
      await page.run(() => press(at('inside'))); expect(outer().open).toBe(false); expect(document.activeElement).toBe(at('next'));
    });
    if (adapter !== 'vanilla' && kind !== 'NavigationDrawer') it('[DIALOG-MARKUP-01] the packaged dialog and the parts have the same markup', async () => {
      await start(kind, { content: false });
      expect(markup(outer())).toBe(kind.startsWith('Drawer') ? DIALOG_MARKUP(' data-side="end"', 'hw-dialog hw-drawer') : DIALOG_MARKUP(''));
    });
    if (adapter !== 'vanilla') it('[DIALOG-LOOK-01] the look is an attribute of the native dialog, and only what was asked for', async () => {
      const page = await start(kind), attributes = () => Object.fromEntries([...outer().attributes].filter(({ name }) => name.startsWith('data-')).map(({ name, value }) => [name, value]));
      const side = kind.startsWith('Dialog') ? {} : { 'data-side': kind === 'NavigationDrawer' ? 'start' : 'end' }; expect(attributes()).toEqual(side);
      if (kind === 'NavigationDrawer') { await page.update({ look: { surface: 'muted' } }); expect(attributes()).toEqual({ ...side, 'data-surface': 'muted' }); return; }
      if (kind.startsWith('Dialog')) { await page.update({ look: { size: 'lg', variant: 'notification', tone: 'danger', placement: 'top', narrowLayout: 'full' } }); expect(attributes()).toEqual({ 'data-size': 'lg', 'data-variant': 'notification', 'data-tone': 'danger', 'data-placement': 'top', 'data-narrow-layout': 'full' }); }
      else { await page.update({ look: { size: 'full', tone: 'danger', side: 'bottom', narrowLayout: 'sheet', surface: 'muted' } }); expect(attributes()).toEqual({ 'data-size': 'full', 'data-tone': 'danger', 'data-side': 'bottom', 'data-narrow-layout': 'sheet', 'data-surface': 'muted' }); }
      expect(warnings).toEqual([]);
    });
    if (adapter !== 'vanilla' && kind !== 'NavigationDrawer') it('[DIALOG-ICON-01] the tone brings its icon into the header, another icon keeps the colour, and false leaves it out', async () => {
      const page = await start(kind), header = outer().querySelector('.hw-dialog-header')!;
      const icon = () => { const tiles = header.querySelectorAll('.hw-dialog-icon'), tile = header.firstElementChild!; expect(tiles.length).toBeLessThan(2); return tiles.length ? [...[...tile.classList].sort(), tile.getAttribute('data-size'), tile.getAttribute('data-tone'), tile.getAttribute('aria-hidden'), tile.querySelector('.hw-icon')!.getAttribute('data-icon')].join(' ') : null; };
      expect(icon()).toBeNull();
      for (const [tone, name] of Object.entries(toneIcons)) { await page.update({ look: { tone: tone as DialogLook['tone'] } }); expect(icon()).toBe(`hw-dialog-icon hw-icon-background lg ${tone} true ${name}`); expect(header.hasAttribute('data-icon')).toBe(false); }
      await page.update({ look: { tone: 'danger', icon: 'search-01' } }); expect(icon()).toBe('hw-dialog-icon hw-icon-background lg danger true search-01');
      await page.update({ look: { icon: 'search-01' } }); expect(icon()).toBe('hw-dialog-icon hw-icon-background lg primary true search-01');
      await page.update({ look: { tone: 'danger', icon: false } }); expect(icon()).toBeNull(); expect(header.getAttribute('data-icon')).toBe('none'); expect(warnings).toEqual([]);
    });
    if (adapter !== 'vanilla' && kind !== 'NavigationDrawer') it('[DIALOG-HANDLE-01] the header shows a bar for a finger where a swipe down closes, and only there', async () => {
      const page = await start(kind), bars = () => outer().querySelectorAll('.hw-dialog-header > .hw-drawer-handle[aria-hidden="true"]:first-child:empty').length;
      expect(bars()).toBe(0); await page.update({ look: { narrowLayout: 'sheet' } }); expect(bars()).toBe(1); await page.update({ look: { narrowLayout: 'full' } }); expect(bars()).toBe(0);
      if (kind.startsWith('Drawer')) { await page.update({ look: { side: 'bottom' } }); expect(bars()).toBe(1); } else await page.update({ look: { narrowLayout: 'sheet' } });
      await page.update({ closeOnBackdrop: false }); expect(bars()).toBe(0);
    });
    if (own) it('[DIALOG-PARTS-01] the title and the description name and describe the dialog while they are there', async () => {
      const page = await start(kind); const refers = (name: string) => document.getElementById(outer().getAttribute(name) ?? '')?.textContent;
      expect([refers('aria-labelledby'), refers('aria-describedby')]).toEqual(['Files', 'Add the files.']);
      await page.update({ description: false }); expect(refers('aria-labelledby')).toBe('Files'); expect(outer().hasAttribute('aria-describedby')).toBe(false);
      await page.update({ description: true, title: false }); expect(outer().hasAttribute('aria-labelledby')).toBe(false); expect(refers('aria-describedby')).toBe('Add the files.'); expect(warnings).toEqual([]);
      await opened(page); expect(warnings).toEqual([expect.stringContaining('opened a dialog that nothing names')]);
      await page.update({ title: true }); expect(refers('aria-labelledby')).toBe('Files');
    });
  });
}
