const controls = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]';

function defineNativeDialog(lateClose: boolean): void {
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: { configurable: true, writable: true, value(this: HTMLDialogElement) {
      if (this.open) throw new DOMException('The dialog is already open.', 'InvalidStateError');
      this.open = true;
      const marked = [...this.querySelectorAll<HTMLElement>('[autofocus]')].find(control => control.matches(controls));
      (marked ?? this.querySelector<HTMLElement>(controls) ?? this).focus();
    } },
    close: { configurable: true, writable: true, value(this: HTMLDialogElement, returnValue?: string) {
      if (!this.open) return;
      this.open = false; if (returnValue !== undefined) this.returnValue = returnValue;
      const report = () => { this.dispatchEvent(new Event('close')); };
      if (lateClose) setTimeout(report); else report();
    } },
  });
}

/** `showModal` and `close` for jsdom, which has neither, with the focusing steps of the platform: the first control with an
 * autofocus attribute, else the first control, else the dialog. The close event comes at once. */
export function stubNativeDialog(): void { defineNativeDialog(false); }
/** The same with a close event that comes in a later task, as it does in a browser. */
export function stubLateNativeDialog(): void { defineNativeDialog(true); }

/** The elements that receive focus while `action` runs, in order. */
export async function focusPath(action: () => unknown): Promise<Element[]> {
  const path: Element[] = []; const note = (event: Event) => { path.push(event.target as Element); };
  document.addEventListener('focusin', note);
  try { await action(); } finally { document.removeEventListener('focusin', note); }
  return path;
}
