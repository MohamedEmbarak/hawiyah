import { booleanAttribute, Directive, ElementRef, HostAttributeToken, Input, Renderer2, inject } from '@angular/core';
import type { AfterViewChecked, DoCheck, OnDestroy } from '@angular/core';
import { isDisabled } from '@hawiyah/core/internal';
import { injectHostAttribute } from './host-attributes';
import { injectIsBrowser } from './platform';

/** An anchor of the application that can be disabled: it then has no href, is not focusable and cancels its activation. */
@Directive()
export abstract class HwDisabledLink implements DoCheck, AfterViewChecked, OnDestroy {
  @Input({transform: booleanAttribute}) disabled = false;
  protected get unavailable(): boolean { return this.disabled; }
  /** Whether the disabled link takes the focus, because it has a reason that can be read. */
  protected get reachable(): boolean { return false; }
  protected readonly host = inject<ElementRef<HTMLAnchorElement>>(ElementRef).nativeElement;
  private readonly renderer = inject(Renderer2);
  private readonly roleAttribute = injectHostAttribute('role');
  private readonly disabledAttribute = injectHostAttribute('aria-disabled');
  private readonly tabindexAttribute = injectHostAttribute('tabindex');
  private savedHref: string | null = null;
  // In the capture phase, so that neither the browser, a router directive nor a listener of the application acts on a disabled link.
  private readonly guard = (event: Event): void => { if (this.unavailable) { event.preventDefault(); event.stopImmediatePropagation(); } };
  private readonly browser = injectIsBrowser();
  constructor() { if (this.browser) { this.host.addEventListener('click', this.guard, true); this.host.addEventListener('auxclick', this.guard, true); } }
  ngDoCheck(): void {
    this.roleAttribute.set(this.unavailable ? 'link' : null);
    this.disabledAttribute.set(this.unavailable ? 'true' : null);
    this.tabindexAttribute.set(this.unavailable ? this.reachable ? '0' : '-1' : null);
    this.syncHref();
  }
  /** Again after the host bindings of the other directives on the anchor, which may write href in the same pass. */
  ngAfterViewChecked(): void { this.syncHref(); }
  // While disabled the href is taken off; the value the application last wrote is put back when disabled ends.
  private syncHref(): void {
    if (this.unavailable) { const href = this.host.getAttribute('href'); if (href !== null) { this.savedHref = href; this.renderer.removeAttribute(this.host, 'href'); } }
    else if (this.savedHref !== null) { if (!this.host.hasAttribute('href')) this.renderer.setAttribute(this.host, 'href', this.savedHref); this.savedHref = null; }
  }
  /** Moves the focus to the link. A disabled link out of the tab order has its tabindex of -1 only to keep a focus that it has, so it takes none. */
  focus(options?: FocusOptions): void { if (!isDisabled(this.host) || this.host.tabIndex >= 0) this.host.focus(options); }
  ngOnDestroy(): void { if (this.browser) { this.host.removeEventListener('click', this.guard, true); this.host.removeEventListener('auxclick', this.guard, true); } }
}

/** The link is the application's own anchor: href, routerLink, ARIA and every native attribute stay on the real element.
 * aria-current, target, rel, role, aria-disabled and tabindex are written only while the directive has a value for them;
 * what the application wrote comes back otherwise. A disabled link has no href, is not focusable and cancels its activation. */
@Directive({selector: 'a[hwLink]', exportAs: 'hwLink', standalone: true, host: {class: 'hw-link', '[attr.data-variant]': 'variant'}})
export class HwLinkDirective extends HwDisabledLink {
  @Input() variant?: 'default' | 'neutral' | 'standalone';
  /** Writes aria-current="page". */
  @Input({transform: booleanAttribute}) current = false;
  /** Writes target="_blank" and adds noopener noreferrer to the rel the anchor was written with. */
  @Input({transform: booleanAttribute}) external = false;
  private readonly authoredRel = inject(new HostAttributeToken('rel'), {optional: true});
  private readonly currentAttribute = injectHostAttribute('aria-current');
  private readonly targetAttribute = injectHostAttribute('target');
  private readonly relAttribute = injectHostAttribute('rel');
  override ngDoCheck(): void {
    this.currentAttribute.set(this.current ? 'page' : null);
    this.targetAttribute.set(this.external ? '_blank' : null);
    this.relAttribute.set(this.external ? [this.authoredRel, 'noopener', 'noreferrer'].filter(Boolean).join(' ') : null);
    super.ngDoCheck();
  }
}
