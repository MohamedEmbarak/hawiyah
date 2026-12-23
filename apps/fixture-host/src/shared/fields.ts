// The cases of the fields a reader types in: one list of fields with their props, rendered by the three frameworks, and
// what the documented markup of the vanilla ones has in common. An id gets the name of its adapter in front.
import { Component } from '@angular/core';
import { HwIdentifierFieldComponent, HwPasswordFieldComponent, HwSearchFieldComponent, HwTextareaComponent, HwTextFieldComponent } from '@hawiyah/angular';
import { IdentifierField, PasswordField, SearchField, Textarea, TextField } from '@hawiyah/react';
import { IdentifierField as VueIdentifierField, PasswordField as VuePasswordField, SearchField as VueSearchField, Textarea as VueTextarea, TextField as VueTextField } from '@hawiyah/vue';
import type { FunctionComponent } from 'react';
import { h as vh, type Component as VueComponent } from 'vue';
import { h, mountAngular, mountReact, mountVue, type Teardown } from '../host';

const kinds = {
  text: { react: TextField, vue: VueTextField, angular: 'hw-text-field' },
  textarea: { react: Textarea, vue: VueTextarea, angular: 'hw-textarea' },
  identifier: { react: IdentifierField, vue: VueIdentifierField, angular: 'hw-identifier-field' },
  password: { react: PasswordField, vue: VuePasswordField, angular: 'hw-password-field' },
  search: { react: SearchField, vue: VueSearchField, angular: 'hw-search-field' },
};
/** A field with the props of the React component. */
export interface FieldItem { kind: keyof typeof kinds; id: string; label?: string; hint?: string; error?: string; required?: boolean; disabled?: boolean; readOnly?: boolean; defaultValue?: string; placeholder?: string; size?: 'sm' | 'md' | 'lg'; variant?: string; [name: string]: unknown }

/** Where a framework spells a name in another way. */
const vueNames: Record<string, string> = { readOnly: 'readonly', autoComplete: 'autocomplete', inputMode: 'inputmode', minLength: 'minlength', maxLength: 'maxlength', onValueChange: 'onUpdate:modelValue' };
const angularNames: Record<string, string> = { defaultValue: 'value', autoComplete: 'autocomplete', inputMode: 'inputmode', dir: 'controlDir', onValueChange: 'valueChange' };
const rename = (props: Record<string, unknown>, names: Record<string, string>) => Object.fromEntries(Object.entries(props).map(([name, value]) => [names[name] ?? name, value]));

/** The fields below each other in a form, in the framework whose section `root` stands in. */
export function mountFields(root: HTMLElement, adapter: 'react' | 'vue' | 'angular', items: readonly FieldItem[]): Teardown | Promise<Teardown> {
  if (adapter === 'react') return mountReact(root, h('form', { className: 'hw-stack' }, items.map(({ kind, id, ...props }) => h(kinds[kind].react as unknown as FunctionComponent<Record<string, unknown>>, { name: id, ...props, key: id, id: `react-${id}` }))));
  if (adapter === 'vue') return mountVue(root, { render: () => vh('form', { class: 'hw-stack' }, items.map(({ kind, id, ...props }) => vh(kinds[kind].vue as VueComponent, { name: id, ...rename(props, vueNames), key: id, id: `vue-${id}` }))) });
  @Component({
    selector: 'fixture-fields',
    standalone: true,
    imports: [HwIdentifierFieldComponent, HwPasswordFieldComponent, HwSearchFieldComponent, HwTextareaComponent, HwTextFieldComponent],
    template: `<form class="hw-stack">${items.map(({ kind, id, ...props }, index) => `<${kinds[kind].angular} controlId="angular-${id}" name="${id}" ${Object.keys(props).map((name) => /^on[A-Z]/.test(name) ? `(${angularNames[name] ?? name})="items[${index}].${name}($event)"` : `[${angularNames[name] ?? name}]="items[${index}].${name}"`).join(' ')} />`).join('')}</form>`,
  })
  class FixtureFields { items = items; }
  return mountAngular(root, FixtureFields);
}

/** The label, the messages and the attributes that every field of the vanilla markup has. */
export function fieldMarkup({ id: name, label, hint, error, required, disabled, readOnly, defaultValue, placeholder, size = 'md', variant = 'outline' }: FieldItem) {
  const id = `vanilla-${name}`, described = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ');
  return {
    id,
    label: label ? `<label class="hw-label" for="${id}">${label}${required ? '<span class="hw-required-marker" aria-hidden="true"> *</span>' : ''}</label>` : '',
    native: `id="${id}" name="${name}" data-size="${size}" data-variant="${variant}"${described ? ` aria-describedby="${described}"` : ''}${error ? ' aria-invalid="true"' : ''}${placeholder ? ` placeholder="${placeholder}"` : ''}${required ? ' required' : ''}${disabled ? ' disabled' : ''}${readOnly ? ' readonly' : ''}`,
    value: defaultValue ?? '',
    messages: `${hint ? `<p class="hw-hint" id="${id}-hint">${hint}</p>` : ''}${error ? `<p class="hw-error" id="${id}-error">${error}</p>` : ''}`,
  };
}
/** An icon inside a field. */
export const iconMarkup = (name: unknown, position: 'start' | 'end', turns = false) => name ? `<span class="hw-icon hw-input-icon" data-icon="${String(name)}" data-size="md" data-position="${position}"${turns ? ' data-directional="true"' : ''} aria-hidden="true"></span>` : '';
