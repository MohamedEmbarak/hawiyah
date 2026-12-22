// The frame of the LOOK cases: a box with a name around every control, so a test finds one state in each adapter alike.
import type { ReactNode } from 'react';
import { h as vh, type VNodeChild } from 'vue';
import { h } from '../host';

export type Shown<T> = readonly (readonly [name: string, content: T])[];

export const reactRow = (shown: Shown<ReactNode>) => h('div', { className: 'fixture-row' }, shown.map(([name, content]) => h('div', { key: name, 'data-look': name }, content)));
export const vueRow = (shown: Shown<VNodeChild>) => vh('div', { class: 'fixture-row' }, shown.map(([name, content]) => vh('div', { key: name, 'data-look': name }, [content])));
/** Static markup and Angular templates. */
export const markupRow = (shown: Shown<string>) => `<div class="fixture-row">${shown.map(([name, content]) => `<div data-look="${name}">${content}</div>`).join('')}</div>`;
