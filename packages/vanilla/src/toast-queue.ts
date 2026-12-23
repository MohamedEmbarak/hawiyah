import type { ToastMessage } from '@hawiyah/core';
import { getToastIcon } from '@hawiyah/core/internal';

export interface ToastWriter {
  write(messages: readonly ToastMessage[]): void;
  /** The message that an element shows, when this writer has made it. */
  find(toast: HTMLElement): ToastMessage | undefined;
  destroy(): void;
}

/** Writes the messages of a queue into a region, with the markup of the other adapters and every text as text. A message
 * that is there already is changed where it stands, so the focus in it stays and a screen reader hears the change once. */
export function createToastWriter(root: HTMLElement, getToneLabel?: (tone: NonNullable<ToastMessage['tone']>) => string): ToastWriter {
  const { ownerDocument: document } = root;
  const make = (name: string, className: string, attributes: Record<string, string> = {}) => {
    const element = document.createElement(name); element.className = className;
    for (const [attribute, value] of Object.entries(attributes)) element.setAttribute(attribute, value);
    return element;
  };
  const created: HTMLElement[] = [];
  const group = (live: 'assertive' | 'polite') => {
    const authored = root.querySelector<HTMLElement>(`:scope > [data-hw-live="${live}"]`); if (authored) return authored;
    const element = make('div', '', { 'data-hw-live': live }); element.removeAttribute('class');
    created.push(element); root[live === 'assertive' ? 'prepend' : 'append'](element);
    return element;
  };
  const groups = [group('assertive'), group('polite')] as const;
  const shown = new Map<string, { element: HTMLElement; message: ToastMessage }>();

  const setText = (element: Element, text: string) => { if (element.textContent !== text) element.textContent = text; };
  const fill = (toast: HTMLElement, message: ToastMessage) => {
    const { tone = 'info', loading, action } = message; const part = (name: string) => toast.querySelector<HTMLElement>(`:scope > .${name}`);
    toast.dataset.tone = tone;

    const icon = loading ? '' : getToastIcon(message); const mark = part('hw-toast-icon');
    if ((mark ? mark.dataset.icon ?? '' : null) !== icon) {
      mark?.remove();
      if (icon) toast.prepend(make('span', 'hw-icon hw-toast-icon', { 'data-icon': icon, 'aria-hidden': 'true' }));
      else if (loading) toast.prepend(make('span', 'hw-spinner hw-toast-icon', { role: 'status', 'aria-hidden': 'true' }));
    }

    let content = part('hw-toast-content');
    if (!content) toast.append(content = make('div', 'hw-toast-content'));
    const word = getToneLabel?.(tone);
    const words = ([['span', word && `${word} `], ['strong', message.title], ['p', message.message]] as const).flatMap(([name, text]) => {
      if (!text) return [];
      const element = content.querySelector(`:scope > ${name}`) ?? document.createElement(name);
      if (name === 'span') element.className = 'hw-sr-only';
      setText(element, text); return [element];
    });
    if (words.length !== content.children.length || words.some((element, index) => element !== content.children[index])) content.replaceChildren(...words);

    const row = part('hw-toast-actions'); let control = row?.querySelector<HTMLElement>('[data-hw-toast-action]'); const name = action?.href == null ? 'button' : 'a';
    if (row && (!action || control?.localName !== name)) { row.remove(); control = undefined; }
    if (action) {
      if (!control) {
        control = name === 'a' ? make('a', 'hw-link') : make('button', 'hw-button', { type: 'button', 'data-variant': 'outline', 'data-size': 'sm' });
        control.setAttribute('data-hw-toast-action', '');
        const actions = make('div', 'hw-toast-actions'); actions.append(control); content.after(actions);
      }
      if (action.href != null) control.setAttribute('href', action.href);
      setText(control, action.label);
    }

    const dismiss = part('hw-toast-dismiss');
    if (message.dismissible === false) dismiss?.remove();
    else if (!dismiss) {
      const button = make('button', 'hw-button hw-toast-dismiss', { type: 'button', 'data-variant': 'ghost', 'data-size': 'md', 'data-hw-dismiss': '' });
      button.append(make('span', 'hw-icon', { 'data-icon': 'cancel-01', 'data-size': 'md', 'aria-hidden': 'true' })); toast.append(button);
    }
  };

  return {
    write(messages) {
      for (const [id, { element }] of shown) if (!messages.some(message => message.id === id)) { element.remove(); shown.delete(id); }
      const own = () => new Set<ChildNode>([...shown.values()].map(({ element }) => element));
      for (const [index, target] of groups.entries()) {
        // From the last to the first, so that an element that keeps its place is not moved.
        const mine = own(); let next = [...target.childNodes].find(node => !mine.has(node)) ?? null;
        for (const message of messages.filter(({ urgent }) => Boolean(urgent) === (index === 0)).reverse()) {
          const element = shown.get(message.id)?.element ?? make('article', 'hw-toast', { 'data-hw-toast': message.id });
          fill(element, message); shown.set(message.id, { element, message });
          if (element.parentNode !== target || element.nextSibling !== next) target.insertBefore(element, next);
          next = element;
        }
      }
    },
    find: toast => [...shown.values()].find(({ element }) => element === toast)?.message,
    destroy() { for (const { element } of shown.values()) element.remove(); for (const element of created) element.remove(); shown.clear(); },
  };
}
