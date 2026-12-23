// A button described once, by the names that the frameworks share, and written as static markup and as an Angular template.
// React and Vue take the same description as their props.

/** A button; with `label` it is an IconButton. Every other name is an attribute, such as `id` or `aria-describedby`. */
export type ButtonShape = Readonly<Record<string, string | boolean | undefined>> & { readonly text?: string };

const directional = /^arrow-(left|right|up-right)-/;
const icon = (name: string | boolean | undefined) => name ? `<span class="hw-icon" data-icon="${name}" aria-hidden="true"${directional.test(String(name)) ? ' data-directional="true"' : ''}></span>` : '';
const attributes = (values: Record<string, unknown>) => Object.entries(values).filter(([, value]) => value !== undefined && value !== false).map(([name, value]) => ` ${name}="${value === true ? 'true' : String(value)}"`).join('');

/** The documented markup, as an application writes it for the vanilla adapter. */
export function buttonMarkup({ text = '', label, icon: first, iconEnd, variant = label === undefined ? 'primary' : 'ghost', size = 'md', shape, type = 'button', fullWidth, onColor, disabled, focusableWhenDisabled, loading, loadingMessage, pressed, defaultPressed, href, external, externalLabel, badge, badgeLabel, tooltip, tooltipPlacement, 'aria-describedby': described, class: own, ...rest }: ButtonShape): string {
  const alone = label !== undefined, link = href !== undefined, id = rest.id ?? 'hw-button', held = pressed ?? defaultPressed;
  const mark = badge || badgeLabel ? `<span class="hw-indicator-mark"${badge ? '' : ' data-dot=""'} aria-hidden="true">${badge ?? ''}</span>` : '';
  const content = alone
    ? `<span aria-hidden="true">${icon(first)}${mark}</span>${badgeLabel ? `<span id="${id}-badge" hidden="">${badgeLabel}</span>` : ''}${tooltip === false ? '' : `<span class="hw-tooltip hw-icon-button-tooltip" aria-hidden="true"${attributes({ 'data-placement': tooltipPlacement })} hidden="">${label}</span>`}${external ? `<span id="${id}-external" hidden="">${externalLabel}</span>` : ''}`
    : `${icon(first)}${text}${icon(iconEnd)}${external ? `<span class="hw-sr-only"> ${externalLabel}</span>` : ''}`;
  const state = link
    ? { ...disabled ? { role: 'link', 'aria-disabled': 'true', tabindex: focusableWhenDisabled ? '0' : '-1' } : { href }, ...external ? { target: '_blank', rel: 'noopener noreferrer' } : {} }
    : { type, 'aria-pressed': held === undefined ? undefined : String(held), 'aria-busy': loading, 'aria-disabled': loading && !disabled || disabled && focusableWhenDisabled };
  const ids = [described, alone && external && `${id}-external`].filter(Boolean).join(' ');
  return `<${link ? 'a' : 'button'}${attributes({ class: `hw-button${alone ? ' hw-icon-button' : ''}${own ? ` ${own}` : ''}`, ...state, 'data-variant': variant, 'data-size': size, 'data-shape': shape, 'data-full-width': fullWidth, 'data-on-color': onColor === undefined ? undefined : String(onColor), id: badgeLabel ? id : undefined, 'aria-label': label, 'aria-labelledby': badgeLabel ? `${id} ${id}-badge` : undefined, 'aria-describedby': ids || undefined, 'data-hw-loading-message': loadingMessage, ...rest })}${!link && disabled && !focusableWhenDisabled ? ' disabled=""' : ''}>${content}</${link ? 'a' : 'button'}>`;
}

/** The same button in an Angular template. `more` holds what the template binds besides, such as `(click)="save()"`. */
export function buttonTemplate({ text = '', ...props }: ButtonShape, more = ''): string {
  const tag = props.href === undefined ? 'button' : 'a';
  return `<${tag} ${props.label === undefined ? 'hwButton' : 'hwIconButton'} ${Object.entries(props).filter(([, value]) => value !== undefined).map(([name, value]) => typeof value === 'boolean' ? `[${name}]="${value}"` : `${name}="${value}"`).join(' ')}${more && ` ${more}`}>${text}</${tag}>`;
}
