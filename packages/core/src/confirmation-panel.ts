/** The outcome a ConfirmationPanel reports. The title states it in words; the tone sets the icon and its colour. */
export type ConfirmationTone = 'success' | 'info' | 'warning';

/** Packaged icon per tone (Hugeicons names in the Hawiyah icon stylesheet). */
export const confirmationIcons: Readonly<Record<ConfirmationTone, string>> = { success: 'checkmark-circle-02', info: 'information-circle', warning: 'alert-02' };
