export interface RemovalFocusOptions {
  /** Selector, evaluated on the container, of the items one of which is being removed. */
  item: string;
  /** Selector, evaluated on an item, of the control that receives focus. */
  control: string;
  /** Receives focus when no other item has an available control, for example the list root with tabindex="-1". */
  fallback?: HTMLElement | null;
}

function available(element: HTMLElement | null | undefined): element is HTMLElement {
  return !!element?.isConnected && !element.matches(':disabled, [disabled], [aria-disabled="true"]') && !element.closest('[hidden], [inert]');
}

/** Keeps keyboard focus when a control removes its own item. Call at activation, before the item is
 * removed, and call the result after every later render: once the item has gone, focus goes to the same
 * control of the next item, else of the previous one, else to `fallback`. Nothing happens unless focus was
 * on the control, the control is gone or unavailable, and focus was not placed elsewhere in the meantime.
 * Safari does not focus a button that is clicked: when nothing else has the focus, the control takes it here.
 * The result acts once. An application may remove the item only after its server has answered, or after a
 * confirmation: while a dialog outside the container holds focus, this waits until the dialog has closed,
 * because the dialog would return focus to the control, which is gone. */
export function prepareRemovalFocus(container: HTMLElement, control: HTMLElement, options: RemovalFocusOptions): () => void {
  const idle = () => {};
  try {
    const doc = container.ownerDocument;
    if (!container.contains(control)) return idle;
    const before = doc.activeElement;
    if (!before || (before !== control && before.contains(control))) control.focus({ preventScroll: true });
    if (!control.contains(doc.activeElement)) return idle;
    const items = Array.from(container.querySelectorAll<HTMLElement>(options.item));
    // The innermost matching item: querySelectorAll lists an outer item before the ones inside it.
    const item = items.filter(candidate => candidate.contains(control)).pop();
    if (!item) return idle;
    const index = items.indexOf(item);
    const neighbors = [...items.slice(index + 1), ...items.slice(0, index).reverse()];
    let consumed = false;
    const settle = () => {
      if (consumed) return;
      try {
        let active = doc.activeElement;
        const dialog = active?.closest<HTMLElement>('dialog, [role="dialog"], [role="alertdialog"]');
        const asking = !!dialog && !dialog.contains(container);
        if (available(control) && container.contains(control)) { consumed = !asking && !control.contains(active); return; }
        if (asking && dialog.localName === 'dialog') {
          // Added once, however many renders come before the dialog closes.
          if ((dialog as HTMLDialogElement).open) { dialog.addEventListener('close', settle, { once: true }); return; }
          // A closed dialog holds focus until the next frame.
          (active as HTMLElement).blur(); active = doc.activeElement;
        }
        consumed = true;
        if (active && active !== doc.body && active !== doc.documentElement && !item.contains(active)) return;
        for (const neighbor of neighbors) {
          if (!container.contains(neighbor)) continue;
          const next = neighbor.querySelector<HTMLElement>(options.control);
          if (!available(next)) continue;
          next.focus({ preventScroll: true });
          if (doc.activeElement === next) return;
        }
        if (options.fallback?.isConnected) options.fallback.focus({ preventScroll: true });
      } catch { /* Focus recovery never breaks the removal itself. */ }
    };
    return settle;
  } catch { return idle; }
}
