import { Component, Input } from '@angular/core';
import type { DoCheck } from '@angular/core';
import { injectHostAttribute } from './host-attributes';

/** The host is the avatar. While no image is shown it is role="img" named by `name`. */
@Component({selector: 'hw-avatar', exportAs: 'hwAvatar', standalone: true, host: {class: 'hw-avatar', '[attr.data-size]': 'size', '[attr.data-variant]': 'variant'}, template: `@if (src && !imageFailed) {<img [src]="src" [alt]="name" (error)="imageFailed = true">} @else {<span aria-hidden="true">{{ initials }}</span>}`})
export class HwAvatarComponent implements DoCheck {
  @Input({required: true}) name = '';
  @Input() size?: 'sm' | 'md' | 'lg' | 'xl' | '40' | '64' | '80' | '120';
  @Input() variant?: 'circle' | 'square';
  private suppliedInitials: string | undefined;
  @Input() set initials(value: string | undefined) { this.suppliedInitials = value; }
  private imageSrc = '';
  @Input() set src(value: string) { this.imageSrc = value; this.imageFailed = false; }
  get src(): string { return this.imageSrc; }
  protected imageFailed = false;
  get initials(): string { return this.suppliedInitials ?? this.name.trim().split(/\s+/u).slice(0, 2).map(part => Array.from(part)[0] ?? '').join(''); }
  // Not host bindings: the role and name an application wrote come back while the image is shown.
  private readonly roleAttribute = injectHostAttribute('role');
  private readonly nameAttribute = injectHostAttribute('aria-label');
  ngDoCheck(): void { const image = !!this.src && !this.imageFailed; this.roleAttribute.set(image ? null : 'img'); this.nameAttribute.set(image ? null : this.name); }
}
