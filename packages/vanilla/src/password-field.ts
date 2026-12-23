import { observeFieldValue, observeFormReset } from '@hawiyah/core';
import { createCleanup, hasText, isDisabled } from '@hawiyah/core/internal';
import { markFailedSubmission } from './failed-submission.js';
import { emit, ensureId, focusOn, remember, required, requireText, text } from './dom.js';
import { bindSettings } from './provider.js';
import type { FocusableController } from './value-controller.js';

/** showLabel and hideLabel are required. showLabel: the option, else the toggle's authored aria-label or text, else data-hw-show-label
 * on the toggle or the root. hideLabel: the option, else data-hw-hide-label on the toggle or the root. */
export interface PasswordFieldOptions {
  showLabel?: string; hideLabel?: string; toggleVariant?: 'icon' | 'text';
  /** Called with the new state after the toggle or a form reset changed the visibility (also as hw:change detail {visible}). */
  onVisibleChange?: (visible: boolean) => void;
}
export interface PasswordFieldController extends FocusableController { readonly visible: boolean; toggle(): void; destroy(): void }
export function createPasswordField(root: HTMLElement, options: PasswordFieldOptions = {}): PasswordFieldController {
  const input = required<HTMLInputElement>(root, '[data-hw-password-input]');
  const button = required<HTMLButtonElement>(root, '[data-hw-password-toggle]');
  const scope = createCleanup();
  const presence = observeFieldValue(input); scope.add(() => presence.destroy());
  const mark = markFailedSubmission(input); scope.add(() => mark.destroy());
  remember(scope, input, ['type']); remember(scope, button, ['aria-pressed', 'aria-label', 'aria-controls', 'type', 'disabled', 'class', 'data-toggle-variant']);
  const children = [...button.childNodes]; scope.add(() => button.replaceChildren(...children));
  const authored = button.getAttribute('aria-label')?.trim() || button.textContent?.trim() || undefined;
  const show = () => text(root, 'showLabel', [options.showLabel, authored, button.dataset.hwShowLabel].find(hasText));
  const hide = () => text(root, 'hideLabel', [options.hideLabel, button.dataset.hwHideLabel].find(hasText));
  bindSettings(scope, root, 'PasswordField', () => render());
  const variant = options.toggleVariant ?? button.dataset.hwToggleVariant ?? root.dataset.hwToggleVariant ?? 'icon';
  button.type = 'button'; button.classList.add('hw-password-toggle'); button.setAttribute('aria-controls', ensureId(scope, input, 'password'));
  button.dataset.toggleVariant = variant === 'text' ? 'text' : 'icon';
  const render = () => {
    const visible = input.type === 'text'; button.setAttribute('aria-pressed', String(visible));
    const label = visible ? hide() : show(); const present = requireText('PasswordField', visible ? 'hideLabel' : 'showLabel', label);
    if (variant === 'text') button.textContent = present ? label! : '';
    else { const icon = input.ownerDocument.createElement('span'); icon.className = 'hw-password-icon'; icon.setAttribute('aria-hidden', 'true'); button.replaceChildren(icon); }
    if (present) button.setAttribute('aria-label', label!); else button.removeAttribute('aria-label'); button.disabled = isDisabled(input);
  };
  const notifyVisible = () => { const visible = input.type === 'text'; emit<'PasswordField'>(root, { visible }); options.onVisibleChange?.(visible); };
  const toggle = () => { if (scope.destroyed || isDisabled(input)) return; input.type = input.type === 'password' ? 'text' : 'password'; render(); notifyVisible(); };
  scope.listen(button, 'click', toggle);
  const reset = observeFormReset(input, () => { if (scope.destroyed) return; const wasVisible = input.type === 'text'; input.type = 'password'; render(); if (wasVisible) notifyVisible(); });
  scope.add(() => reset.destroy());
  const Observer = input.ownerDocument.defaultView?.MutationObserver;
  if (Observer) { const observer = new Observer(render); observer.observe(input, { attributes: true, attributeFilter: ['disabled'] }); scope.add(() => observer.disconnect()); }
  requireText('PasswordField', 'hideLabel', hide()); render(); return { get visible() { return input.type === 'text'; }, toggle, focus: focusOn(scope, () => input), destroy: () => scope.destroy() };
}
