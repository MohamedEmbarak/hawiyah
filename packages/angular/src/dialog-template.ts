import { headingTemplate } from './heading-template';

/** The one template of hw-dialog and hw-drawer. Internal: not exported from public-api.ts.
 * The footer region is always rendered, because projection cannot be detected; it holds no white space,
 * so the stylesheet hides it with :empty while nothing is projected. */
export function dialogTemplate(footer: 'hwDialogFooter' | 'hwDrawerFooter', drawer = false): string {
  return `<dialog #dialog class="hw-dialog${drawer ? ' hw-drawer' : ''}" ${drawer ? '[class.hw-navigation-drawer]="navigation" [attr.data-side]="side"' : ''} [attr.aria-label]="ariaLabel" [attr.aria-labelledby]="ariaLabelledby ?? titleId" [attr.aria-describedby]="ariaDescribedby ?? (description ? descriptionId : null)" (close)="nativeClosed()" (cancel)="cancelledBackdrop()" (pointerdown)="backdropStart($event)" (pointercancel)="resetBackdrop()" (click)="backdrop($event)"><header class="hw-dialog-header">${headingTemplate('titleLevel', '{{ title }}', ' [id]="titleId"')}<button class="hw-button" data-variant="ghost" data-size="md" type="button" [attr.aria-label]="texts.need('closeLabel', closeLabel)" (click)="close()"><hw-icon name="cancel-01" size="md" /></button></header><div class="hw-dialog-body">@if (description) {<p [id]="descriptionId">{{ description }}</p>}<ng-content /></div><footer class="hw-dialog-footer"><ng-content select="[${footer}]" /></footer></dialog>`;
}
