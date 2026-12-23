import { headingTemplate } from './heading-template';

/** What stands first in the header of a dialog: the bar for a finger, and the icon that shows the kind of the dialog. */
export const dialogHeaderStart = `@if (handle) {<span class="hw-drawer-handle" aria-hidden="true"></span>}@if (glyph; as name) {<hw-featured-icon class="hw-dialog-icon" [icon]="name" size="lg" [tone]="tone ?? 'primary'" />}`;

/** The one template of hw-dialog and hw-drawer. Internal: not exported from public-api.ts.
 * The footer region is always rendered, because projection cannot be detected; it holds no white space,
 * so the stylesheet hides it with :empty while nothing is projected. */
export function dialogTemplate(footer: 'hwDialogFooter' | 'hwDrawerFooter', drawer = false): string {
  return `<dialog #dialog class="hw-dialog${drawer ? ' hw-drawer' : ''}" ${drawer ? '[attr.data-side]="side" [attr.data-surface]="surface"' : '[attr.data-variant]="variant" [attr.data-placement]="placement"'} [attr.data-size]="size" [attr.data-tone]="tone" [attr.data-narrow-layout]="narrowLayout" [attr.closedby]="closeOnEscape ? null : 'none'" [attr.aria-label]="ariaLabel" [attr.aria-labelledby]="ariaLabelledby ?? titleId" [attr.aria-describedby]="ariaDescribedby ?? (description ? descriptionId : describedByParts)"><header class="hw-dialog-header" [attr.data-icon]="icon === false ? 'none' : null">${dialogHeaderStart}${headingTemplate('titleLevel', '{{ title }}', ' [id]="titleId"')}@if (showCloseButton) {<button class="hw-button" data-variant="ghost" data-size="md" type="button" [attr.aria-label]="texts.need('closeLabel', closeLabel)" (click)="requestClose($event)"><hw-icon name="cancel-01" size="md" /></button>}</header><div class="hw-dialog-body">@if (description) {<p [id]="descriptionId">{{ description }}</p>}<ng-content /></div><footer class="hw-dialog-footer"><ng-content select="[${footer}]" /></footer></dialog>`;
}
