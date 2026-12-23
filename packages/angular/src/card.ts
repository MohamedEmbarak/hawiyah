import { booleanAttribute, Component, ElementRef, Input, ViewChild } from '@angular/core';
import type { AfterViewInit } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { checkItemContent } from '@hawiyah/core/internal';
import { forwardedAriaHost } from './host-attributes';
import { injectIsBrowser } from './platform';

@Component({selector: 'hw-card', exportAs: 'hwCard', standalone: true, imports: [NgTemplateOutlet], host: forwardedAriaHost, template: `
  <ng-template #content><header class="hw-card-header"><ng-content select="[hwCardHeader]" /></header><div class="hw-card-body"><ng-content /></div><footer class="hw-card-footer"><ng-content select="[hwCardFooter]" /></footer></ng-template>
  @if (href !== undefined) {
    <a #link class="hw-card hw-card-action" [attr.href]="disabled ? null : href" [attr.target]="target" [attr.rel]="rel" [attr.data-variant]="variant" [attr.data-disabled]="disabled || null" [attr.aria-disabled]="disabled || null" [attr.role]="disabled ? 'link' : null" [attr.tabindex]="disabled ? -1 : null" [attr.aria-label]="ariaLabel" [attr.aria-labelledby]="ariaLabelledby" [attr.aria-describedby]="ariaDescribedby" (click)="guard($event)"><ng-container [ngTemplateOutlet]="content" /></a>
  } @else {
    <article class="hw-card" [attr.data-variant]="variant" [attr.data-disabled]="disabled || null" [attr.aria-label]="ariaLabel" [attr.aria-labelledby]="ariaLabelledby" [attr.aria-describedby]="ariaDescribedby" (click)="guard($event)"><ng-container [ngTemplateOutlet]="content" /></article>
  }`})
export class HwCardComponent implements AfterViewInit {
  private readonly browser = injectIsBrowser();
  @Input() variant?: 'default' | 'flat' | 'elevated' | 'outlined' | 'ghost';
  /** Written on the host, these reach the article or the anchor; the host keeps none of them. */
  @Input({alias: 'aria-label'}) ariaLabel: string | null = null;
  @Input({alias: 'aria-labelledby'}) ariaLabelledby: string | null = null;
  @Input({alias: 'aria-describedby'}) ariaDescribedby: string | null = null;
  @Input() href: string | undefined;
  @Input() target: string | undefined;
  @Input() rel: string | undefined;
  @Input({transform: booleanAttribute}) disabled = false;
  @ViewChild('link') private link?: ElementRef<HTMLAnchorElement>;
  /** Moves the focus to a card with `href`, which is a link; a disabled one takes none. */
  focus(options?: FocusOptions): void { if (!this.disabled) this.link?.nativeElement.focus(options); }
  ngAfterViewInit(): void { if (this.browser) checkItemContent('hw-card', [this.link?.nativeElement]); }
  protected guard(event: MouseEvent) { if (this.disabled) { event.preventDefault(); event.stopPropagation(); } }
}
