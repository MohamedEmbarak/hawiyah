// The form of the cases radio-group and checkbox-group in the four adapters. The two cases differ in their component
// and in their texts: groups below each other, one that a Field names, one with a hidden legend inside a narrow card,
// and the two buttons.
import { Component } from '@angular/core';
import { HwCheckboxGroupComponent, HwFieldComponent, HwRadioGroupComponent } from '@hawiyah/angular';
import type { Option } from '@hawiyah/core';
import { CheckboxGroup, Field, RadioGroup } from '@hawiyah/react';
import { enhance } from '@hawiyah/vanilla';
import { CheckboxGroup as VueCheckboxGroup, Field as VueField, RadioGroup as VueRadioGroup } from '@hawiyah/vue';
import { h as vh, type Component as VueComponent } from 'vue';
import type { FunctionComponent } from 'react';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';

export interface ChoiceGroup {
  id: string;
  options: Option[];
  label?: string;
  labelHidden?: boolean;
  orientation?: 'horizontal';
  hint?: string;
  error?: string;
  value?: string | string[];
  required?: boolean;
  /** CheckboxGroup only. */
  requiredMessage?: string;
  disabled?: boolean;
  readOnly?: boolean;
}
export interface ChoiceForm {
  groups: ChoiceGroup[];
  /** The Field that names `named`, which has no label of its own. */
  field: { label: string; hint: string };
  named: ChoiceGroup;
  /** Its legend is hidden, because the heading of the card shows the same text. */
  card: ChoiceGroup;
  submit: string;
  reset: string;
}

const narrow = { maxInlineSize: '16rem' };

export function choiceGroups(type: 'radio' | 'checkbox', form: (t: FixtureContext['t']) => ChoiceForm): FixtureCase {
  const empty = type === 'radio' ? '' : [];
  return {
    vanilla(root, { t }) {
      const { groups, field, named, card, submit, reset } = form(t);
      const markup = (group: ChoiceGroup, naming = '') => {
        const id = `vanilla-${group.id}`, described = [group.hint && `${id}-hint`, group.error && `${id}-error`].filter(Boolean).join(' ');
        return `<fieldset class="hw-field hw-${type}-group" id="${id}" data-hw="${type}-group" data-orientation="${group.orientation ?? 'vertical'}"${group.readOnly ? ' data-hw-readonly="true"' : ''}${group.requiredMessage ? ` data-hw-required="true" data-hw-required-message="${group.requiredMessage}"` : ''}${naming}${described ? ` aria-describedby="${described}"` : ''}${group.error ? ' aria-invalid="true"' : ''}${group.disabled ? ' disabled' : ''}>
          ${group.label ? `<legend class="hw-label${group.labelHidden ? ' hw-sr-only' : ''}">${group.label}${group.required ? '<span class="hw-required-marker" aria-hidden="true"> *</span>' : ''}</legend>` : ''}
          <div class="hw-choice-list">${group.options.map(({ value, label, description, disabled }, index) => `<label class="hw-choice" for="${id}-${index}"><input class="hw-${type}" type="${type}" id="${id}-${index}" name="${group.id}" value="${value}"${[group.value].flat().includes(value) ? ' checked' : ''}${type === 'radio' && group.required ? ' required' : ''}${group.disabled || disabled ? ' disabled' : ''}${description ? ` aria-labelledby="${id}-${index}-label" aria-describedby="${id}-${index}-description"><span id="${id}-${index}-label">${label}</span><span class="hw-choice-description" id="${id}-${index}-description">${description}</span>` : `>${label}`}</label>`).join('')}</div>
          ${group.hint ? `<p class="hw-hint" id="${id}-hint">${group.hint}</p>` : ''}${group.error ? `<p class="hw-error" id="${id}-error">${group.error}</p>` : ''}
        </fieldset>`;
      };
      html(root, `<form class="hw-stack">
        ${groups.map((group) => markup(group)).join('')}
        <div class="hw-field"><label class="hw-label" id="vanilla-${named.id}-label" for="vanilla-${named.id}">${field.label}</label>${markup(named, ` aria-labelledby="vanilla-${named.id}-label" aria-describedby="vanilla-${named.id}-field-hint"`)}<p class="hw-hint" id="vanilla-${named.id}-field-hint">${field.hint}</p></div>
        <div class="hw-card" style="max-inline-size: ${narrow.maxInlineSize}"><div class="hw-card-header"><h3>${card.label}</h3></div><div class="hw-card-body">${markup(card)}</div></div>
        <div class="hw-cluster"><button class="hw-button" data-variant="primary" type="submit">${submit}</button><button class="hw-button" data-variant="secondary" type="reset">${reset}</button></div>
      </form>`);
      return enhance(root);
    },
    react(root, { t }) {
      const { groups, field, named, card, submit, reset } = form(t);
      const Group = (type === 'radio' ? RadioGroup : CheckboxGroup) as FunctionComponent<Record<string, unknown>>;
      const render = ({ id, value, ...group }: ChoiceGroup) => h(Group, { ...group, key: id, id: `react-${id}`, name: id, defaultValue: value });
      return mountReact(root, h('form', { className: 'hw-stack' },
        groups.map(render),
        h(Field, { ...field, controlId: `react-${named.id}` }, render(named)),
        h('div', { className: 'hw-card', style: narrow }, h('div', { className: 'hw-card-header' }, h('h3', null, card.label)), h('div', { className: 'hw-card-body' }, render(card))),
        h('div', { className: 'hw-cluster' }, h('button', { className: 'hw-button', 'data-variant': 'primary', type: 'submit' }, submit), h('button', { className: 'hw-button', 'data-variant': 'secondary', type: 'reset' }, reset))));
    },
    vue(root, { t }) {
      const { groups, field, named, card, submit, reset } = form(t);
      const Group = (type === 'radio' ? VueRadioGroup : VueCheckboxGroup) as VueComponent;
      const render = ({ id, value, readOnly, ...group }: ChoiceGroup) => vh(Group, { ...group, key: id, id: `vue-${id}`, name: id, defaultValue: value, readonly: readOnly });
      return mountVue(root, { render: () => vh('form', { class: 'hw-stack' }, [
        groups.map(render),
        vh(VueField, { ...field, controlId: `vue-${named.id}` }, () => render(named)),
        vh('div', { class: 'hw-card', style: narrow }, [vh('div', { class: 'hw-card-header' }, vh('h3', card.label)), vh('div', { class: 'hw-card-body' }, [render(card)])]),
        vh('div', { class: 'hw-cluster' }, [vh('button', { class: 'hw-button', 'data-variant': 'primary', type: 'submit' }, submit), vh('button', { class: 'hw-button', 'data-variant': 'secondary', type: 'reset' }, reset)]),
      ]) });
    },
    angular(root, { t }) {
      const content = form(t);
      const group = (name: string) => `<hw-${type}-group [controlId]="'angular-' + ${name}.id" [name]="${name}.id" [options]="${name}.options" [label]="${name}.label ?? ''" [labelHidden]="${name}.labelHidden ?? false" [orientation]="${name}.orientation ?? 'vertical'" [hint]="${name}.hint ?? ''" [error]="${name}.error ?? ''"
        [value]="$any(${name}.value ?? empty)" [required]="${name}.required ?? false" [disabled]="${name}.disabled ?? false" [readOnly]="${name}.readOnly ?? false"${type === 'checkbox' ? ` [requiredMessage]="${name}.requiredMessage ?? ''"` : ''} />`;
      @Component({
        selector: `fixture-${type}-group`,
        standalone: true,
        imports: [type === 'radio' ? HwRadioGroupComponent : HwCheckboxGroupComponent, HwFieldComponent],
        template: `<form class="hw-stack">
          @for (group of form.groups; track group.id) {${group('group')}}
          <hw-field controlId="angular-${content.named.id}" [label]="form.field.label" [hint]="form.field.hint">${group('form.named')}</hw-field>
          <div class="hw-card" style="max-inline-size: ${narrow.maxInlineSize}"><div class="hw-card-header"><h3>{{ form.card.label }}</h3></div><div class="hw-card-body">${group('form.card')}</div></div>
          <div class="hw-cluster"><button class="hw-button" data-variant="primary" type="submit">{{ form.submit }}</button><button class="hw-button" data-variant="secondary" type="reset">{{ form.reset }}</button></div>
        </form>`,
      })
      class FixtureChoiceGroups {
        form = content;
        empty = empty;
      }
      return mountAngular(root, FixtureChoiceGroups);
    },
  };
}
