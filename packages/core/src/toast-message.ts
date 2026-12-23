import type { toneIcons } from './tone-icons.js';

/** A message of ToastRegion. The application keeps the list: the component reports, and the application changes it.
 * `Content` is what the adapter renders: text, and in React any phrasing content. */
export interface ToastMessage<Content = string> {
  /** Keys the message, so two messages may not share one. Every event reports it. */
  id: string;
  title?: Content;
  message: Content;
  /** Default `info`. */
  tone?: keyof typeof toneIcons;
  /** Announced at once, in the middle of what a screen reader is saying. */
  urgent?: boolean;
  /** `false` leaves the dismiss button out. */
  dismissible?: boolean;
  /** Milliseconds after which the message leaves by itself, in place of the `duration` of the region. `null` keeps it. */
  duration?: number | null;
}
