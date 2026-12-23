import { getCurrentInstance, h } from 'vue';
import type { PropType, VNode } from 'vue';
import type { IconName } from '@hawiyah/core';
import { Icon } from './icon.js';

export const inputIconProps = {
  /** An icon at the start of the field, beside its text: a packaged one, or a name of the application for which a CSS rule
   * sets `--hw-icon-image`. It is decoration, because the label says what the field is for. An action or a unit stands in an
   * InputGroup. */
  icon: String as PropType<IconName>,
  /** An icon at the end of the field. */
  iconEnd: String as PropType<IconName>,
} as const;
/** An icon that lies over the input. A press on it reaches the input. */
export const inputIcon = (name: IconName | undefined, position: 'start' | 'end') => name ? h(Icon, { name, size: 'md', class: 'hw-input-icon', 'data-position': position }) : null;

/** The props that stand beside the text. A template keeps the spelling with hyphens. */
const parts = ['icon', 'iconEnd', 'icon-end'];
/** Called in setup. Its result puts the input together with what stands beside its text: the box stands from the first render
 * on when the application writes one of these props, also an undefined one, and it stays. A box that came or went would
 * replace the input and take its focus and its text. */
export function useInputBox(props: { icon?: IconName; iconEnd?: IconName }): (input: VNode) => VNode {
  let stands = false;
  return input => {
    const given = getCurrentInstance()?.vnode.props ?? {};
    stands ||= parts.some(part => part in given);
    return stands ? h('div', { class: 'hw-input-control' }, [inputIcon(props.icon, 'start'), input, inputIcon(props.iconEnd, 'end')]) : input;
  };
}
