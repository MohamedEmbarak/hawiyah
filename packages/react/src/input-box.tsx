'use client';
import { useRef } from 'react';
import type { ReactNode } from 'react';
import type { IconName } from '@hawiyah/core';
import { Icon } from './icon.js';

export interface InputIcons {
  /** An icon at the start of the field, beside its text: a packaged one, or a name of the application for which a CSS rule
   * sets `--hw-icon-image`. It is decoration, because the label says what the field is for. An action or a unit stands in an
   * InputGroup. */
  icon?: IconName;
  /** An icon at the end of the field. */
  iconEnd?: IconName;
}
/** An icon that lies over the input. A press on it reaches the input. */
export const inputIcon = (name: IconName | undefined, position: 'start' | 'end') => name ? <Icon name={name} size="md" className="hw-input-icon" data-position={position} /> : null;

const parts = ['icon', 'iconEnd'] as const satisfies (keyof InputIcons)[];
/** The input with what stands beside its text. `given` are the props as the application writes them: the box stands from the
 * first render on when one of these is written, also an undefined one, and it stays. A box that came or went would replace
 * the input and take its focus and its text. */
export function InputBox({ given, children }: { given: InputIcons; children: ReactNode }) {
  const stands = useRef(false); stands.current ||= parts.some(part => part in given);
  return stands.current ? <div className="hw-input-control">{inputIcon(given.icon, 'start')}{children}{inputIcon(given.iconEnd, 'end')}</div> : children;
}
