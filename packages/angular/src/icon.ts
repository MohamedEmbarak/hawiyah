import { afterNextRender, booleanAttribute, Component, ElementRef, inject, Injector, Input } from '@angular/core';
import type { DoCheck, OnChanges, SimpleChanges } from '@angular/core';
import type { IconName } from '@hawiyah/core';
import { checkIcon, isDirectionalIcon } from '@hawiyah/core/internal';
import { hostHasName, injectHostAttribute } from './host-attributes';

declare const ngDevMode: unknown;

/** Call in an injection context, and the result from ngDoCheck. An icon with a name is an image; without one it is
 * decoration, and hidden from assistive technology. A name that the application writes on the host counts. */
export function injectIconRole(): (label?: string) => void {
  const host: HTMLElement = inject(ElementRef).nativeElement;
  const role = injectHostAttribute('role'), name = injectHostAttribute('aria-label'), hidden = injectHostAttribute('aria-hidden');
  return label => { name.offer(label?.trim() ? label : null); const named = hostHasName(host); role.set(named ? 'img' : null); hidden.set(named ? null : 'true'); };
}
/** Call in an injection context, and the result when the name of the icon has changed. Development only: core looks after
 * the next render in a browser whether the icon has artwork. */
export function injectIconCheck(component: string, icon: (host: HTMLElement) => Element | null): () => void {
  const host: HTMLElement = inject(ElementRef).nativeElement, injector = inject(Injector);
  return () => { if (typeof ngDevMode === 'undefined' || ngDevMode !== false) afterNextRender(() => { checkIcon(component, icon(host)); }, { injector }); };
}

/** The host is the icon. name is an input, not an attribute of the element, and is removed from the host. */
@Component({selector: 'hw-icon', exportAs: 'hwIcon', standalone: true, host: {class: 'hw-icon', '[attr.name]': 'null', '[attr.data-icon]': 'name', '[attr.data-directional]': "turns ? 'true' : null"}, template: ''})
export class HwIconComponent implements OnChanges, DoCheck {
  /** A packaged icon, or an icon of the application: a class or an attribute rule that sets `--hw-icon-image`. */
  @Input({required: true}) name: IconName = '';
  /** 14, 20 or 24px. Without it the icon takes the size that the component around it gives, and 24px on its own. */
  @Input() size?: 'sm' | 'md' | 'lg';
  /** What the icon says to assistive technology. Beside a text that says the same leave it out: the icon is then hidden. */
  @Input() label?: string;
  /** Whether the icon turns in a right-to-left page. The arrows to the left, to the right and out of the page do so without
   * it; `false` is for a direction that is meant physically, `true` for an arrow of the application. */
  @Input({transform: (value: unknown) => value == null ? undefined : booleanAttribute(value)}) directional?: boolean;
  private readonly writeRole = injectIconRole();
  private readonly sizeAttribute = injectHostAttribute('data-size');
  private readonly check = injectIconCheck('hw-icon', host => host);
  protected get turns(): boolean { return isDirectionalIcon(this.name, this.directional); }
  ngOnChanges(changes: SimpleChanges): void { if (changes['name']) this.check(); }
  ngDoCheck(): void { this.writeRole(this.label); this.sizeAttribute.set(this.size ?? null); }
}
