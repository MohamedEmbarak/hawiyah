import { Component, Input } from '@angular/core';

@Component({selector: 'hw-divider', exportAs: 'hwDivider', standalone: true, template: `<hr class="hw-divider" [attr.data-tone]="tone" [attr.aria-orientation]="orientation">`})
export class HwDividerComponent {
  @Input() tone?: 'neutral' | 'primary' | 'gold' | 'tertiary';
  @Input() orientation?: 'horizontal' | 'vertical';
}
