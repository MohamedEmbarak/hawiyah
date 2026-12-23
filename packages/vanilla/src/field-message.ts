import { hasText, type CleanupScope } from '@hawiyah/core/internal';
import { ensureId, remember } from './dom.js';

/** The error message a field controller produces, with its id in the aria-describedby of `described`. It is written
 * into an authored `[data-hw-error]`, else into a `p.hw-error` created after the hint. An `.hw-error` with text that
 * the application wrote comes first: then nothing is produced. Call the result with undefined to take the message away. */
export function createFieldMessage(scope: CleanupScope, root: HTMLElement, described: HTMLElement, id: string,
  write: (target: HTMLElement, message: string) => void = (target, message) => { target.textContent = message; }): (message: string | undefined) => void {
  const slot = root.querySelector<HTMLElement>('[data-hw-error]');
  const content = slot ? [...slot.childNodes] : [];
  const role = slot?.getAttribute('role') ?? null;
  const authored = described.getAttribute('aria-describedby');
  let created: HTMLElement | undefined, shown: string | undefined;
  remember(scope, described, ['aria-describedby']);
  if (slot) { remember(scope, slot, ['id', 'role']); scope.add(() => slot.replaceChildren(...content)); }
  scope.add(() => created?.remove());
  const describe = (target?: HTMLElement) => {
    const ids = [...new Set([...(authored ?? '').split(/\s+/u), target?.id ?? ''].filter(Boolean))].join(' ');
    if (ids) described.setAttribute('aria-describedby', ids); else if (authored === null) described.removeAttribute('aria-describedby');
  };
  return message => {
    const written = [...root.querySelectorAll('.hw-error')].some(node => node !== slot && node !== created && hasText(node.textContent));
    const next = written || !hasText(message) ? undefined : message;
    if (next === shown) return;
    shown = next;
    if (next === undefined) {
      if (slot) { slot.replaceChildren(...content); if (role === null) slot.removeAttribute('role'); else slot.setAttribute('role', role); }
      created?.remove(); created = undefined;
      describe(); return;
    }
    let target = slot ?? created;
    if (!target) {
      target = created = root.ownerDocument.createElement('p'); target.className = 'hw-error';
      const hint = root.querySelector('.hw-hint'); if (hint) hint.after(target); else root.append(target);
    }
    if (!target.id) { if (root.ownerDocument.getElementById(`${id}-error`)) ensureId(scope, target, 'error'); else target.id = `${id}-error`; }
    target.setAttribute('role', 'alert'); write(target, next); describe(target);
  };
}
