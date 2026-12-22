import type { IconName } from './icons.js';

/** The packaged icon of each tone, the same in every component that shows what kind of message it is. The icon is decoration
 * beside a text that says so in words. */
export const toneIcons = {
  info: 'information-circle',
  success: 'checkmark-circle-02',
  warning: 'alert-02',
  danger: 'cancel-circle',
  neutral: 'minus-sign-circle',
} as const satisfies Readonly<Record<string, IconName>>;
