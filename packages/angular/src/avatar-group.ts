import { Component, ElementRef, Input, inject } from '@angular/core';
import type { DoCheck } from '@angular/core';
import { HwAvatarComponent } from './avatar';
import { hostHasName, injectHostAttribute } from './host-attributes';
import { HwTexts } from './text';

export interface HwAvatarItem { name: string; src?: string; initials?: string; size?: 'sm' | 'md' | 'lg' | 'xl' | '40' | '64' | '80' | '120'; variant?: 'circle' | 'square' }
/** The host is the group; each member is an hw-avatar. role and aria-label are written as hw-button-group writes them. */
@Component({selector: 'hw-avatar-group', exportAs: 'hwAvatarGroup', standalone: true, imports: [HwAvatarComponent], host: {class: 'hw-avatar-group'}, template: `@for (item of visibleItems; track $index) {<hw-avatar [name]="item.name" [src]="item.src || ''" [initials]="item.initials" [size]="item.size" [variant]="item.variant" />}@if (remaining > 0) {<span class="hw-avatar" role="img" [attr.aria-label]="texts.call('getOverflowLabel', getOverflowLabel, [remaining])">+{{ remaining }}</span>}`})
export class HwAvatarGroupComponent implements DoCheck {
  protected readonly texts = new HwTexts('hw-avatar-group');
  /** Name of the group. Required unless the host carries aria-label or aria-labelledby. */
  @Input() label = ''; @Input() items: readonly HwAvatarItem[] = []; @Input() max = 5;
  /** Accessible name of the "+N" marker; count is the number of hidden avatars. */
  @Input() getOverflowLabel?: string | ((count: number) => string);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly role = injectHostAttribute('role'); private readonly name = injectHostAttribute('aria-label');
  ngDoCheck(): void { this.role.set('group'); this.name.set(this.label || null); if (!this.label && !hostHasName(this.host)) this.texts.need('label', this.label); }
  protected get visibleItems() {
    const rounded = Math.floor(this.max);
    return this.items.slice(0, Number.isNaN(rounded) ? 5 : Math.max(0, rounded));
  } protected get remaining() { return this.items.length - this.visibleItems.length; } }
