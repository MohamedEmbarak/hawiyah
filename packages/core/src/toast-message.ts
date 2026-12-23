import type { IconName } from './icons.js';
import { toneIcons } from './tone-icons.js';

/** The one thing that a message lets the reader do, such as "Undo": a link when it has `href`, otherwise a button that is
 * rendered only while the application handles the action. */
export interface ToastAction { label: string; href?: string }
/** A message of ToastRegion. The application keeps the list: the component reports, and the application changes it.
 * `Content` is what the adapter renders: text, and in React any phrasing content. */
export interface ToastMessage<Content = string> {
  /** Keys the message, so two messages may not share one. Every event reports it. */
  id: string;
  title?: Content;
  message: Content;
  /** Default `info`. The icon and its colour show it; say it in the title or the message as well ("Payment failed"). */
  tone?: keyof typeof toneIcons;
  /** A packaged icon in place of that of the tone; it keeps the colour. `false` leaves the icon out. */
  icon?: IconName | false;
  /** A ring turns in the place of the icon, because what the message says is still going on. The message stays until the
   * application changes it. */
  loading?: boolean;
  /** Announced at once, in the middle of what a screen reader is saying. */
  urgent?: boolean;
  /** `false` leaves the dismiss button out. */
  dismissible?: boolean;
  /** A message with an action stays until somebody takes it away. The page itself needs a second way to the same function,
   * because a message is easy to miss. */
  action?: ToastAction;
  /** Milliseconds after which the message leaves by itself, in place of the `duration` of the region. `null` keeps it. */
  duration?: number | null;
}

/** The icon of a message: its own, else that of its tone. `null` when it has none. */
export function getToastIcon({ icon, tone = 'info' }: Pick<ToastMessage<unknown>, 'icon' | 'tone'>): IconName | null {
  return icon === false ? null : icon || toneIcons[tone];
}
