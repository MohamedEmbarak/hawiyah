// When an overlay renders its content (`mount`), and when it says that its movement has ended. The adapters mount the same
// page in their own way. A vanilla page holds its content itself, so it runs the cases of the movement alone.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetTextWarnings, type ContentMount } from '../../packages/core/dist/index.js';
import { stubNativeDialog } from './native-dialog';

export type OverlayKind = 'Dialog' | 'Drawer' | 'DialogRoot' | 'DrawerRoot' | 'Popover';
export interface OverlayOptions { mount?: ContentMount; defaultOpen?: boolean }
/**
 * `#opener` opens the overlay. Its content is `#field`, an input that asks for the first focus, and `#done`, with which the
 * application closes it: in the footer of a packaged dialog, which has the title "Files" and the description "Add the files.".
 * The parts of a root belong to the content.
 */
export interface MountedOverlay {
  /** What the application heard, in order: `open:<state>` and `complete:<state>`. */
  log: string[];
  /** What the reader does, with everything that follows from it. */
  run(action: () => unknown): Promise<void>;
  unmount(): Promise<void>;
}
export type MountOverlay = (kind: OverlayKind, options: OverlayOptions) => Promise<MountedOverlay>;

const at = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T | null;
const overlay = () => document.querySelector<HTMLElement>('dialog, .hw-popover-panel')!;
const isOpen = () => overlay() instanceof HTMLDialogElement ? (overlay() as HTMLDialogElement).open : !overlay().hidden;
/** Gives the next change of the overlay a movement, which ends when the returned function is called. */
function move(): () => void {
  const element = overlay(); let end!: () => void; const finished = new Promise<void>(resolve => { end = resolve; });
  element.getAnimations = () => [{ effect: { target: element, getComputedTiming: () => ({ endTime: 120 }) }, finished }] as unknown as Animation[];
  return () => { element.getAnimations = () => []; end(); };
}

function pages(mount: MountOverlay): MountOverlay {
  const mounted: MountedOverlay[] = [];
  beforeEach(() => { stubNativeDialog(); vi.spyOn(console, 'warn').mockImplementation(() => {}); });
  afterEach(async () => { for (const page of mounted.splice(0)) await page.unmount(); vi.restoreAllMocks(); resetTextWarnings(); document.body.replaceChildren(); });
  return async (kind, options) => { const page = await mount(kind, options); mounted.push(page); return page; };
}
const open = (page: MountedOverlay) => page.run(() => at('opener')!.click()), close = (page: MountedOverlay) => page.run(() => at('done')!.click());

export function overlayContentCases(adapter: string, mount: MountOverlay): void {
  describe.each<OverlayKind>(['Dialog', 'Drawer', 'DialogRoot', 'DrawerRoot', 'Popover'])(`${adapter} %s: the content`, kind => {
    const start = pages(mount), field = () => at<HTMLInputElement>('field');
    /** A dialog moves the focus into its content. A popover leaves it on the button. */
    const expectFocus = () => { if (kind !== 'Popover') expect(document.activeElement).toBe(field()); };

    it('[OVERLAY-CONTENT-01] it is there from the start without a word about it, and keeps what the reader typed', async () => {
      const page = await start(kind, {}); expect(field()).not.toBeNull(); const first = field()!;
      await open(page); expectFocus(); first.value = 'Plan'; await close(page); expect(isOpen()).toBe(false); await open(page); expect(field()).toBe(first); expect(first.value).toBe('Plan');
    });
    it('[OVERLAY-CONTENT-02] "visited" brings it with the first opening, in time for the focus, and keeps it with what the reader typed', async () => {
      const page = await start(kind, { mount: 'visited' }); expect([field(), at('done')]).toEqual([null, null]);
      // The overlay itself is there for `aria-controls`, and a packaged one has its title and its description.
      if (kind === 'Popover') expect(at('opener')!.getAttribute('aria-controls')).toBe(overlay().id);
      expect(overlay().textContent!.trim()).toBe(kind === 'Dialog' || kind === 'Drawer' ? 'FilesAdd the files.' : '');
      await open(page); expectFocus(); const first = field()!; first.value = 'Plan'; expect(at('done')).not.toBeNull();
      await close(page); expect(isOpen()).toBe(false); expect(field()).toBe(first); await open(page); expect(field()).toBe(first); expect(first.value).toBe('Plan'); expectFocus();
    });
    it('[OVERLAY-CONTENT-03] "active" has it while the overlay is open, until the movement of closing has ended, and then anew', async () => {
      const page = await start(kind, { mount: 'active' }); expect(field()).toBeNull();
      await open(page); expectFocus(); const first = field()!; first.value = 'Plan';
      const end = move(); await close(page); expect(isOpen()).toBe(false); expect(field()).toBe(first); expect(page.log.at(-1)).toBe('open:false');
      await page.run(end); expect(page.log.at(-1)).toBe('complete:false'); expect([field(), at('done')]).toEqual([null, null]);
      await open(page); expectFocus(); expect(field()).not.toBe(first); expect(field()!.value).toBe('');
    });
    it('[OVERLAY-CONTENT-04] what opens again on its way out keeps its content', async () => {
      const page = await start(kind, { mount: 'active' }); await open(page); const first = field()!; first.value = 'Plan';
      const end = move(); await close(page); await open(page); await page.run(end); expect(isOpen()).toBe(true); expect(field()).toBe(first); expect(first.value).toBe('Plan');
    });
    it('[OVERLAY-CONTENT-05] an overlay that is open from the start has its content', async () => {
      for (const mode of ['visited', 'active'] as const) { const page = await start(kind, { mount: mode, defaultOpen: true }); expect(isOpen(), mode).toBe(true); expect(field(), mode).not.toBeNull(); expectFocus(); await page.unmount(); document.body.replaceChildren(); }
    });
  });
}

export function popoverMotionCases(adapter: string, mount: MountOverlay): void {
  describe(`${adapter} Popover: the end of a movement`, () => {
    const start = pages(mount);
    it('[POPOVER-COMPLETE-01] it says when a movement has ended, with the state that was reached', async () => {
      const page = await start('Popover', {}); expect(page.log).toEqual([]);
      const opened = move(); await open(page); expect(page.log).toEqual(['open:true']); await page.run(opened); expect(page.log.splice(0)).toEqual(['open:true', 'complete:true']);
      // Without a movement it comes right after the change.
      await close(page); expect(page.log.splice(0)).toEqual(['open:false', 'complete:false']);
      // What turns back before its end says only where it arrives.
      const turned = move(); await open(page); const last = move(); await close(page); await page.run(turned); expect(page.log.splice(0)).toEqual(['open:true', 'open:false']);
      await page.run(last); expect(page.log).toEqual(['complete:false']);
    });
    it('[POPOVER-COMPLETE-02] one that is open from the start says it once, and one that is gone says nothing', async () => {
      const page = await start('Popover', { defaultOpen: true }); expect(page.log.splice(0)).toEqual(['complete:true']);
      const end = move(); await close(page); expect(page.log.splice(0)).toEqual(['open:false']); await page.unmount(); end(); await new Promise(resolve => setTimeout(resolve)); expect(page.log).toEqual([]);
    });
  });
}
