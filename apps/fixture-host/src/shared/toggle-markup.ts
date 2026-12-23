// A ToggleGroup described once, by the names that the frameworks share, and written as static markup and as an Angular
// template. React and Vue take the same description as their props.

export interface SegmentShape { readonly value: string; readonly label: string; readonly icon?: string; readonly disabled?: boolean; readonly disabledReason?: string }
export interface ToggleShape {
  readonly id: string; readonly label: string; readonly options: readonly SegmentShape[]; readonly value?: string | readonly string[]; readonly multiple?: boolean; readonly name?: string;
  readonly variant?: 'segmented' | 'outline'; readonly orientation?: 'horizontal' | 'vertical'; readonly fullWidth?: boolean; readonly iconOnly?: boolean; readonly labelHidden?: boolean;
  readonly required?: boolean; readonly disabled?: boolean; readonly readOnly?: boolean; readonly hint?: string; readonly error?: string;
  readonly clearLabel?: string; readonly clearedMessage?: string; readonly requiredMessage?: string;
}

const directional = /^arrow-(left|right|up-right)-/;
const attributes = (values: Record<string, unknown>) => Object.entries(values).filter(([, value]) => value !== undefined && value !== false && value !== '').map(([name, value]) => ` ${name}="${value === true ? 'true' : String(value)}"`).join('');

/** The documented markup, as an application writes it for the vanilla adapter. `drawn` is the own content of a segment. */
export function toggleMarkup({ id, label, options, value, multiple, name, variant = 'segmented', orientation = 'horizontal', fullWidth, iconOnly, labelHidden, required, disabled, readOnly, hint, error, clearLabel, clearedMessage, requiredMessage }: ToggleShape, drawn?: (item: SegmentShape, index: number) => string): string {
  const chosen = typeof value === 'string' ? [value] : value ?? [];
  const reason = (option: SegmentShape, index: number) => option.disabled && option.disabledReason ? `${id}-${index}-reason` : undefined;
  const segments = options.map((option, index) => {
    const own = drawn?.(option, index), alone = iconOnly && Boolean(own || option.icon), selected = chosen.includes(option.value), off = disabled || option.disabled, why = reason(option, index);
    const aria = { 'aria-label': own && !alone ? option.label : undefined, 'aria-labelledby': alone ? `${id}-${index}-name` : undefined, 'aria-describedby': why };
    const icon = option.icon ? `<span class="hw-icon" data-icon="${option.icon}" aria-hidden="true"${directional.test(option.icon) ? ' data-directional="true"' : ''}></span>` : '';
    const content = `${own ?? `${icon}${alone ? '' : option.label}`}${alone ? `<span class="hw-tooltip" role="tooltip" id="${id}-${index}-name" hidden>${option.label}</span>` : ''}`;
    return multiple
      ? `<button${attributes({ type: 'button', class: 'hw-button', 'data-variant': 'secondary', 'data-size': 'md', 'data-hw-value': option.value, 'aria-pressed': String(selected), ...aria, 'data-disabled': off, 'aria-disabled': readOnly || Boolean(why && !disabled) })}${off && (!why || disabled) ? ' disabled' : ''}>${content}</button>`
      : `<label${attributes({ 'data-selected': selected, 'data-disabled': off })}><input${attributes({ type: 'radio', name: name ?? id, value: option.value, ...aria, 'aria-disabled': readOnly })}${selected ? ' checked' : ''}${readOnly ? ' readonly' : ''}${required ? ' required' : ''}${off ? ' disabled' : ''}>${content}</label>`;
  }).join('');
  const reasons = options.map((option, index) => { const own = reason(option, index); return own ? `<p class="hw-option-reason" id="${own}">${option.disabledReason}</p>` : ''; }).join('');
  return `<fieldset${attributes({ id, class: 'hw-toggle-group', role: multiple ? undefined : 'radiogroup', 'aria-labelledby': multiple ? undefined : `${id}-legend`, 'aria-required': !multiple && required, 'aria-orientation': !multiple && orientation === 'vertical' ? 'vertical' : undefined, 'aria-describedby': [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' '), 'aria-invalid': Boolean(error), 'data-variant': variant, 'data-orientation': orientation, 'data-full-width': fullWidth,
    'data-hw': 'toggle-group', 'data-hw-multiple': multiple, 'data-hw-name': multiple ? name : undefined, 'data-hw-required': multiple && required, 'data-hw-readonly': readOnly, 'data-hw-clear-label': clearLabel, 'data-hw-cleared-message': clearedMessage, 'data-hw-required-message': requiredMessage })}${disabled ? ' disabled' : ''}>`
    + `<legend class="hw-label${labelHidden ? ' hw-sr-only' : ''}"${multiple ? '' : ` id="${id}-legend"`}>${label}${required ? '<span class="hw-required-marker" aria-hidden="true"> *</span>' : ''}</legend><div class="hw-toggle-group-list">${segments}</div>${reasons}`
    + `${hint ? `<p class="hw-hint" id="${id}-hint">${hint}</p>` : ''}${error ? `<p class="hw-error" id="${id}-error">${error}</p>` : ''}</fieldset>`;
}

/** The same group in an Angular template. `more` holds what the template binds besides, such as `(valueChange)="save($event)"`. */
export function toggleTemplate({ id, ...shape }: ToggleShape, more = ''): string {
  const bound = Object.entries({ controlId: id, ...shape }).filter(([, value]) => value !== undefined);
  return `<hw-toggle-group ${bound.map(([name, value]) => typeof value === 'string' ? `${name}="${value}"` : `[${name}]='${JSON.stringify(value)}'`).join(' ')}${more && ` ${more}`} />`;
}
