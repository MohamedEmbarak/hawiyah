// The buttons of button-markup.ts as nodes of React and Vue, and as one row of them in each adapter.
import { Button, IconButton } from '@hawiyah/react';
import { createButton } from '@hawiyah/vanilla';
import { Button as VueButton, IconButton as VueIconButton } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html } from '../host';
import type { ButtonShape } from './button-markup';

/** `more` holds what the case adds in this adapter, such as a listener or a key. */
export const reactButton = ({ text, ...props }: ButtonShape, more: object = {}) => 'label' in props ? h(IconButton, { ...props, ...more } as never) : h(Button, { ...props, ...more } as never, text);
export const vueButton = ({ text, ...props }: ButtonShape, more: object = {}) => 'label' in props ? vh(VueIconButton, { ...props, ...more } as never) : vh(VueButton, { ...props, ...more } as never, () => text);
/** Shows static markup and gives every button in it its controller. */
export function mountButtons(root: HTMLElement, markup: string): () => void {
  html(root, markup);
  const controllers = [...root.querySelectorAll<HTMLElement>('.hw-button')].map((button) => createButton(button));
  return () => { for (const controller of controllers) controller.destroy(); root.replaceChildren(); };
}
