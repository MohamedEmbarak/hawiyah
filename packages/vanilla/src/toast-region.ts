import { createCleanup, getToastDuration, hasText, isDisabled, observeToastRegion } from '@hawiyah/core/internal';
import type { ToastMessage, ToastQueue } from '@hawiyah/core';
import { emit, eventElement, named, remember, requireText, templated, text, writeText } from './dom.js';
import { bindSettings } from './provider.js';
import { createToastWriter } from './toast-queue.js';

/** Title of a toast for the `{title}` placeholder of data-hw-dismiss-label. */
function toastTitle(toast: HTMLElement): string {
  const heading = toast.querySelector('[data-hw-toast-title], strong, h2, h3, h4');
  return (heading ?? toast.querySelector('.hw-toast-content, p'))?.textContent?.trim() ?? '';
}
/** Counts the regions and the messages that need an id. */
let nextId = 0;
/** The time that the author gives a message or the region. Without a number the message stays. */
const authoredDuration = (element: HTMLElement) => element.dataset.hwDuration === undefined ? undefined : Number(element.dataset.hwDuration || NaN);
export interface ToastRegionOptions {
  /** The messages come from a queue (`createToastQueue` of `@hawiyah/core`): the region writes them itself, with every text as text, and takes a
   * message out of the queue when it is dismissed or its time is over. A message that is added while a modal dialog is in front waits until that
   * has closed. Without a queue the messages are the markup of the application, which is in the page already and cannot wait. */
  queue?: ToastQueue;
  /** For the messages of a queue: a word for the tone, such as "Error:", which a screen reader hears before the message. Give it when the titles
   * and messages do not say it themselves. */
  getToneLabel?: (tone: NonNullable<ToastMessage['tone']>) => string;
  variant?: 'default' | 'inline' | 'banner';
  /** Where the messages stand in the window: `top-end` without it. `inline` leaves them in the flow of the page, as the variant `inline` does. A page with a header that stays at the top sets `--hw-toast-header-offset`. */
  position?: 'inline' | 'top-start' | 'top-center' | 'top-end' | 'bottom-start' | 'bottom-center' | 'bottom-end';
  /** Accessible name of the region (data-hw-label), unless the markup names it. Required. */
  label?: string;
  /** Accessible name of a toast's dismiss button that has no authored name (data-hw-dismiss-label="… {title}"). Required when a message can be dismissed. */
  getDismissLabel?: string | ((toast: HTMLElement) => string);
  /** Milliseconds after which a message leaves by itself (data-hw-duration), 5000 or more. A message can have a time of its own (data-hw-duration on
   * the message, without a number to keep it). Without one it stays, and so does every message that is urgent, that has data-tone="danger", that cannot be
   * dismissed or that holds an action or a link. The time stops while the reader is at the messages or away from the page. */
  duration?: number | null;
  /** Keys that move the focus to the messages, and back from there, in the format of `aria-keyshortcuts` (data-hw-shortcut): "F8", "Alt+T". They work
   * while a message is shown. Escape leads back as well. Tell people the keys, for example in the label: "Notifications, F8". */
  shortcut?: string;
  onDismiss?: (id: string) => void;
  /** The time of a message is over. Without this option `onDismiss` hears of it. */
  onExpire?: (id: string) => void;
  /** The button with data-hw-toast-action in a message was pressed; a link with it needs no handler. When the application takes the message away
   * in response, the focus goes on to the next one. */
  onAction?: (id: string) => void;
}
export interface ToastRegionController { dismiss(target: string | HTMLElement): void; destroy(): void }
export function createToastRegion(root: HTMLElement, options: ToastRegionOptions = {}): ToastRegionController {
  const scope = createCleanup();
  bindSettings(scope, root, 'ToastRegion', () => sync());
  remember(scope, root, ['role', 'aria-live', 'aria-atomic', 'aria-label', 'aria-keyshortcuts', 'tabindex', 'data-variant', 'data-position']);
  const originalRole = root.getAttribute('role');
  const originalLive = root.getAttribute('aria-live');
  const own = (element: HTMLElement) => {
    const owner = element.closest('.hw-toast-region, [data-hw="toast-region"]');
    return root.contains(element) && (!owner || owner === root || !root.contains(owner));
  };
  if (options.variant) root.dataset.variant = options.variant;
  if (options.position) root.dataset.position = options.position;
  const shortcut = options.shortcut ?? root.dataset.hwShortcut;
  if (shortcut) root.setAttribute('aria-keyshortcuts', shortcut);
  if (hasText(options.label) || !named(root)) writeText(root, 'aria-label', 'ToastRegion', 'label', text(root, 'label', options.label));
  const dismissLabel = templated(root, 'getDismissLabel', options.getDismissLabel, (toast: HTMLElement) => ({ title: toastTitle(toast) }));
  if (!root.hasAttribute('tabindex')) root.tabIndex = -1;

  const { queue } = options; const writer = queue && createToastWriter(root, options.getToneLabel);
  if (writer) scope.add(writer.destroy);
  const grouped = root.querySelectorAll<HTMLElement>(':scope > :is([data-hw-live="polite"], [data-hw-live="assertive"], [role="status"], [role="alert"], [aria-live="polite"], [aria-live="assertive"]):not([data-hw-toast], .hw-toast)');
  for (const bucket of grouped) {
    const urgency = bucket.dataset.hwLive ?? bucket.getAttribute('aria-live');
    const urgent = urgency ? urgency === 'assertive' : bucket.getAttribute('role') === 'alert';
    remember(scope, bucket, ['role', 'aria-live', 'aria-atomic', 'aria-relevant']);
    bucket.setAttribute('role', urgent ? 'alert' : 'status');
    bucket.setAttribute('aria-live', urgent ? 'assertive' : 'polite');
    if (!bucket.hasAttribute('aria-relevant')) bucket.setAttribute('aria-relevant', 'additions text');
  }
  // A status and an alert are read as a whole unless they say otherwise, and a new message would repeat the older ones.
  for (const live of grouped.length ? grouped : [root]) if (!live.hasAttribute('aria-atomic')) live.setAttribute('aria-atomic', 'false');
  if (grouped.length) {
    // A section with a name is a region by itself.
    if (root.localName === 'section') { if (originalRole === 'alert' || originalRole === 'status') root.removeAttribute('role'); } else if (!originalRole || originalRole === 'alert' || originalRole === 'status') root.setAttribute('role', 'region');
    if (originalLive !== 'off') root.removeAttribute('aria-live');
  } else {
    if (!originalRole) root.setAttribute('role', 'status');
    if (!originalLive) root.setAttribute('aria-live', originalRole === 'alert' ? 'assertive' : 'polite');
  }

  const protectedControls = new Map<HTMLElement, string | null>();
  const generatedLabels = new Map<HTMLElement, string>();
  const dismissedNotices = new Set<HTMLElement>();
  const idOf = (toast: HTMLElement) => toast.id || toast.dataset.hwToast || '';
  /** What this controller has written inside the messages, to take it back. */
  const written = new Map<HTMLElement, Map<string, string>>();
  const write = (element: HTMLElement, name: string, value: string) => {
    if (!written.has(element)) written.set(element, new Map());
    element.setAttribute(name, value); written.get(element)!.set(name, value);
  };
  const takeBack = (element: HTMLElement) => {
    for (const [name, value] of written.get(element) ?? []) if (element.getAttribute(name) === value) element.removeAttribute(name);
    written.delete(element);
  };
  const base = root.id || `hw-toast-region-${++nextId}`;
  const restoreControl = (button: HTMLElement) => {
    const hidden = protectedControls.get(button);
    if (hidden === null) button.removeAttribute('hidden');
    else if (hidden !== undefined) button.setAttribute('hidden', hidden);
    protectedControls.delete(button);
  };
  const restoreLabel = (button: HTMLElement) => {
    if (button.getAttribute('aria-label') === generatedLabels.get(button)) button.removeAttribute('aria-label');
    generatedLabels.delete(button);
  };
  // Before the first writing, so that an error in the middle of the start is undone as well.
  scope.add(() => {
    for (const button of protectedControls.keys()) restoreControl(button);
    for (const button of generatedLabels.keys()) restoreLabel(button);
    for (const notice of dismissedNotices) notice.hidden = false;
    dismissedNotices.clear();
    for (const element of [...written.keys()]) takeBack(element);
  });
  const sync = () => {
    for (const button of protectedControls.keys()) if (!own(button)) restoreControl(button);
    for (const button of generatedLabels.keys()) if (!own(button)) restoreLabel(button);
    for (const notice of dismissedNotices) if (!own(notice)) { notice.hidden = false; dismissedNotices.delete(notice); }
    for (const element of [...written.keys()]) if (!own(element)) takeBack(element);
    // A change inside a message is read with its title and not as a single word.
    for (const content of root.querySelectorAll<HTMLElement>('.hw-toast-content:not([aria-atomic])')) if (own(content)) write(content, 'aria-atomic', 'true');
    // Two messages can have the same action, so each action is described by its message.
    for (const action of root.querySelectorAll<HTMLElement>('[data-hw-toast-action]:not([aria-describedby])')) {
      const toast = action.closest<HTMLElement>('[data-hw-toast]'); const content = toast?.querySelector<HTMLElement>('.hw-toast-content');
      if (!content || !own(action)) continue;
      if (!content.id) write(content, 'id', `${base}-${encodeURIComponent(idOf(toast!) || ++nextId)}`);
      write(action, 'aria-describedby', content.id);
    }
    for (const button of root.querySelectorAll<HTMLElement>('[data-hw-dismiss]')) {
      const toast = button.closest<HTMLElement>('[data-hw-toast]');
      if (!toast || !own(toast) || !own(button)) continue;
      if (toast.dataset.hwDismissible === 'false') {
        if (!protectedControls.has(button)) protectedControls.set(button, button.getAttribute('hidden'));
        // Written once: each writing would call the observer again.
        if (!button.hidden) button.hidden = true;
      } else if (protectedControls.has(button)) restoreControl(button);
      const generated = generatedLabels.get(button);
      const current = button.getAttribute('aria-label');
      if (current?.trim() && current !== generated) { generatedLabels.delete(button); continue; }
      if (button.hasAttribute('aria-labelledby') || (!options.getDismissLabel && button.textContent?.replace(/[×x\s]/gi, ''))) {
        if (generated !== undefined) restoreLabel(button);
        continue;
      }
      const label = dismissLabel(toast);
      if (!requireText('ToastRegion', 'getDismissLabel', label, 'a message can be dismissed')) { if (generated !== undefined) restoreLabel(button); continue; }
      button.setAttribute('aria-label', label!);
      generatedLabels.set(button, label!);
    }
  };
  /** What stays of a queue while a modal dialog is in front of the region. */
  let held: readonly ToastMessage[] | null = null;
  const region = observeToastRegion<ToastMessage>(root, {
    getDuration: (_id, toast) => {
      const usual = options.duration === undefined ? authoredDuration(root) : options.duration; const message = writer?.find(toast);
      if (message) return getToastDuration(message, usual);
      if (toast.querySelector('a[href], [data-hw-toast-action]')) return null;
      const live = toast.closest('[role="alert"], [aria-live="assertive"]');
      return getToastDuration({ duration: authoredDuration(toast), tone: toast.dataset.tone as ToastMessage['tone'], urgent: !!live && root.contains(live), dismissible: toast.dataset.hwDismissible !== 'false' }, usual);
    },
    onExpire: (_id, toast) => close(toast, options.onExpire ? 'expire' : 'dismiss'),
    onHold: queue && (messages => { held = messages; if (!scope.destroyed) show(); }),
    getShortcut: () => shortcut,
  });
  scope.add(region.destroy);
  const update = () => { sync(); region.sync(queue?.messages); };
  const show = () => { if (queue) writer!.write(held ?? queue.messages); update(); };
  if (queue) scope.add(queue.subscribe(show));
  show();
  const Observer = root.ownerDocument.defaultView?.MutationObserver;
  if (Observer) {
    const observer = new Observer(update);
    observer.observe(root, {childList: true, subtree: true, attributes: true, attributeFilter: ['data-hw-dismissible', 'data-hw-duration', 'data-tone', 'hidden']});
    scope.add(() => observer.disconnect());
  }
  const close = (target: string | HTMLElement, reason: 'dismiss' | 'expire') => {
    if (scope.destroyed) return;
    const toast = typeof target === 'string' ? [...root.querySelectorAll<HTMLElement>('[data-hw-toast]')].find(node => own(node) && (node.id === target || node.dataset.hwToast === target)) : target;
    if (!toast || !own(toast) || !toast.hasAttribute('data-hw-toast') || toast.hidden) return;
    const message = writer?.find(toast); if (message ? message.dismissible === false : toast.dataset.hwDismissible === 'false') return;
    const id = idOf(toast); region.prepareFocus(toast);
    if (message) queue!.dismiss(id); else { dismissedNotices.add(toast); toast.hidden = true; }
    try {
      if (reason === 'expire') { emit<'ToastRegion'>(root, {expire: id}); options.onExpire?.(id); } else { emit<'ToastRegion'>(root, {dismiss: id}); options.onDismiss?.(id); }
    } finally { region.sync(queue?.messages); }
  };
  scope.listen(root, 'click', event => {
    const button = eventElement(event)?.closest<HTMLElement>('[data-hw-dismiss], [data-hw-toast-action]:not(a[href])');
    if (!button || !own(button) || isDisabled(button)) return;
    const toast = button.closest<HTMLElement>('[data-hw-toast]');
    if (!toast || !own(toast)) return;
    event.preventDefault();
    if (button.hasAttribute('data-hw-dismiss')) { close(toast, 'dismiss'); return; }
    const id = idOf(toast); region.prepareFocus(button);
    emit<'ToastRegion'>(root, {action: id}); options.onAction?.(id);
  });
  return {dismiss: target => close(target, 'dismiss'), destroy: () => scope.destroy()};
}
