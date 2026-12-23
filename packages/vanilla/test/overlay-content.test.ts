import { expect, it } from 'vitest';
import { createMenu, createPopover } from '../src/index';
import { popoverMotionCases, type MountOverlay } from '../../../tests/helpers/overlay-content-cases';

const mount: MountOverlay = async (_kind, { defaultOpen = false }) => {
  const container = document.createElement('div'); document.body.append(container); const log: string[] = [];
  container.innerHTML = `<div class="hw-popover"><button type="button" id="opener" data-hw-trigger>Open</button><div class="hw-popover-panel" data-hw-panel aria-label="Files" ${defaultOpen ? '' : 'hidden'}><input id="field"><button type="button" id="done">Done</button></div></div>`;
  const root = container.firstElementChild as HTMLElement;
  // The options and the event say the same, so the application may use either.
  const heard: string[] = []; root.addEventListener('hw:change', event => { const [[name, open]] = Object.entries((event as CustomEvent<Record<string, boolean>>).detail) as [[string, boolean]]; heard.push(`${name === 'open' ? 'open' : 'complete'}:${open}`); });
  const popover = createPopover(root, { onOpenChange: open => { log.push(`open:${open}`); }, onOpenChangeComplete: open => { log.push(`complete:${open}`); if (heard.at(-1) !== log.at(-1)) throw new Error(`The event said ${heard.at(-1)} and the option ${log.at(-1)}.`); } });
  root.querySelector('#done')!.addEventListener('click', () => popover.close(true));
  const run = async (action: () => unknown) => { action(); await new Promise(resolve => setTimeout(resolve)); };
  await run(() => {});
  return { log, run, unmount: async () => { popover.destroy(); container.remove(); } };
};
popoverMotionCases('Vanilla', mount);

it('[POPOVER-COMPLETE-03] a menu, which has the panel of a popover, sends only what its own options report', async () => {
  const root = document.createElement('div'); root.innerHTML = '<button type="button" data-hw-trigger>Actions</button><div data-hw-panel hidden><button type="button" role="menuitem">Copy</button></div>'; document.body.append(root);
  const heard: unknown[] = []; root.addEventListener('hw:change', event => { heard.push((event as CustomEvent).detail); }); const menu = createMenu(root);
  for (const change of [menu.show, menu.close]) { change(); await new Promise(resolve => setTimeout(resolve)); }
  expect(heard).toEqual([{ open: true }, { open: false }]); menu.destroy(); root.remove();
});
