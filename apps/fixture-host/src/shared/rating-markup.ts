// A Rating described once, by the names that the frameworks share, and written as static markup and as an Angular template.
// React and Vue take the same description as their props.

export interface RatingShape {
  readonly id: string; readonly label: string; readonly value?: number; readonly max?: number; readonly name?: string;
  readonly required?: boolean; readonly disabled?: boolean; readonly readOnly?: boolean; readonly hint?: string; readonly error?: string;
  readonly clearLabel?: string; readonly clearedMessage?: string; readonly requiredMessage?: string;
}

const attributes = (values: Record<string, unknown>) => Object.entries(values).filter(([, value]) => value !== undefined && value !== false && value !== '').map(([name, value]) => ` ${name}="${String(value)}"`).join('');

/** The documented markup, as an application writes it for the vanilla adapter. `nameOf` names each star, such as "3 of 5". */
export function ratingMarkup({ id, label, value = 0, max = 5, name, required, disabled, readOnly, hint, error, clearLabel, clearedMessage, requiredMessage }: RatingShape, nameOf: (value: number, max: number) => string): string {
  const stars = Array.from({ length: max }, (_, index) => index + 1).map((star) => `<label${attributes({ 'data-selected': star <= value })}><input${attributes({ type: 'radio', name: name ?? id, value: star, 'aria-label': nameOf(star, max), 'aria-disabled': readOnly })}${star === value ? ' checked' : ''}${required ? ' required' : ''}><span aria-hidden="true">★</span></label>`).join('');
  return `<fieldset${attributes({ id, class: 'hw-field hw-rating', role: 'radiogroup', 'aria-labelledby': `${id}-legend`, 'aria-required': required, 'aria-describedby': [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' '), 'aria-invalid': error && 'true', 'data-hw': 'rating', 'data-hw-readonly': readOnly, 'data-hw-clear-label': clearLabel, 'data-hw-cleared-message': clearedMessage, 'data-hw-required-message': requiredMessage })}${disabled ? ' disabled' : ''}>`
    + `<legend class="hw-label" id="${id}-legend">${label}${required ? '<span class="hw-required-marker" aria-hidden="true"> *</span>' : ''}</legend>${stars}${hint ? `<p class="hw-hint" id="${id}-hint">${hint}</p>` : ''}${error ? `<p class="hw-error" id="${id}-error">${error}</p>` : ''}</fieldset>`;
}

/** The same rating in an Angular template, whose class holds `nameOf`. `more` is what the template binds besides. */
export function ratingTemplate({ id, ...shape }: RatingShape, more = ''): string {
  const bound = Object.entries({ controlId: id, ...shape }).filter(([, value]) => value !== undefined);
  return `<hw-rating [getRatingLabel]="nameOf" ${bound.map(([name, value]) => typeof value === 'string' ? `${name}="${value}"` : `[${name}]="${JSON.stringify(value)}"`).join(' ')}${more && ` ${more}`} />`;
}
