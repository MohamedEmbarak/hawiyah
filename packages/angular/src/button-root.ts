import { afterNextRender, booleanAttribute, ChangeDetectorRef, DestroyRef, Directive, ElementRef, EventEmitter, HostAttributeToken, inject, Input, Output, Renderer2 } from '@angular/core';
import type { AfterViewChecked, DoCheck, OnInit } from '@angular/core';
import { announce } from '@hawiyah/core';
import { prepareAnnouncer } from '@hawiyah/core/internal';
import { HW_BUTTON_DEFAULTS } from './button-context';
import { injectHostAttribute } from './host-attributes';
import { injectIsBrowser } from './platform';
import { injectPressGuard } from './press';
import type { HwTexts } from './text';

export type HwButtonVariant = 'primary' | 'default' | 'secondary' | 'outline' | 'outline-white' | 'light' | 'danger' | 'outline-danger' | 'ghost-danger' | 'ghost' | 'soft' | 'link';
/** A boolean input that also tells "not given". A declaration, because the compiler reads no function from a constant. */
function optionalBoolean(value: unknown): boolean | undefined { return value == null ? undefined : booleanAttribute(value); }

/** What hwButton and hwIconButton share: the look, the states and the rule of a press. The host is the button or the anchor
 * that the application writes, so native form, keyboard and event semantics stay, and an address is a link: an anchor with
 * href or routerLink. A button is type="button" unless a type is written; `type`, `disabled` and `loading` are inputs, so
 * `[attr.type]` and `[attr.disabled]` bound on the element are not supported. On an anchor no type is written. */
@Directive({host: {class: 'hw-button', '[attr.data-variant]': 'variant', '[attr.data-size]': "size ?? around?.size() ?? 'md'", '[attr.data-on-color]': 'onColor', '[attr.type]': "type ?? (native ? 'button' : null)", '[attr.disabled]': "unavailable && native && !reachable ? '' : null"}})
export abstract class HwButtonRoot implements OnInit, DoCheck, AfterViewChecked {
  @Input() variant: HwButtonVariant = 'primary';
  /** "md" unless the hw-button-group or the hw-toolbar around the button says otherwise. */
  @Input() size?: 'sm' | 'md' | 'lg';
  /** The button stands on a coloured or dark surface and takes its colours from it. A hero or a bar sets it once for
   * everything in it, with `data-on-color="true"`; `false` takes it back for one button. */
  @Input({transform: optionalBoolean}) onColor?: boolean;
  @Input({transform: booleanAttribute}) disabled = false;
  /** With `disabled`: the button keeps its place in the tab order, so that a reader finds it and hears why it is
   * unavailable. Say the reason beside it and name that text in `aria-describedby`. */
  @Input({transform: optionalBoolean}) focusableWhenDisabled?: boolean;
  /** A native button is type="button" unless this says otherwise: write type="submit" on the button that submits. */
  @Input() type: string | null = null;
  /** The operation of the button is running: it keeps its focus, its label and its colours, shows a ring, and a press does
   * nothing. Say how it ended with a toast, an alert or a new heading. A link has no such state. */
  @Input({transform: booleanAttribute}) loading = false;
  /** What a screen reader hears once when `loading` starts, such as "Sending your request". Required with `loading`. */
  @Input() loadingMessage = '';
  /** The button stays pressed; null, the default, is a button without that state. The label is the same in both states. A
   * press changes it while (pressedChange) is bound; without that the application changes it. */
  @Input({transform: (value: unknown): boolean | null => value == null ? null : booleanAttribute(value)}) pressed: boolean | null = null;
  @Output() readonly pressedChange = new EventEmitter<boolean>();
  /** On an anchor: opens a new tab. */
  @Input({transform: booleanAttribute}) external = false;
  /** What a screen reader hears after the label, such as "opens in a new tab". Required with `external`. */
  @Input() externalLabel = '';
  /** The native element, for example the trigger that a dialog gives the focus back to. */
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected abstract readonly texts: HwTexts;
  /** @internal Set by hwMenuTrigger and hwPopoverTrigger: whether what the button opens is disabled. */
  popupDisabled: () => boolean = () => false;
  protected readonly around = inject(HW_BUTTON_DEFAULTS, {optional: true});
  protected readonly native = this.element.tagName === 'BUTTON';
  private readonly browser = injectIsBrowser();
  private readonly renderer = inject(Renderer2);
  private readonly changes = inject(ChangeDetectorRef);
  private readonly destroyed = inject(DestroyRef);
  private readonly authoredRel = inject(new HostAttributeToken('rel'), {optional: true});
  // Not host bindings: what the application wrote stays while the button has no value of its own.
  private readonly attributes = {
    busy: injectHostAttribute('aria-busy'), disabled: injectHostAttribute('aria-disabled'), pressed: injectHostAttribute('aria-pressed'),
    role: injectHostAttribute('role'), tabindex: injectHostAttribute('tabindex'), target: injectHostAttribute('target'), rel: injectHostAttribute('rel'),
  };
  private wasLoading = false;
  private savedHref: string | null = null;
  constructor() {
    injectPressGuard(() => this.guarded);
    if (this.browser) afterNextRender(() => { if (this.texts.shared('loadingMessage', this.loadingMessage)) prepareAnnouncer(); });
  }
  /** Moves the focus to the element, as its own method does. */
  focus(options?: FocusOptions): void { this.element.focus(options); }
  protected get unavailable(): boolean { return this.disabled || this.popupDisabled() || Boolean(this.around?.disabled()); }
  protected get reachable(): boolean { return this.unavailable && (this.focusableWhenDisabled ?? this.around?.focusableWhenDisabled() ?? false); }
  /** Unavailable for the reader but not for the browser: the press is stopped. */
  private get guarded(): boolean { return this.native ? this.reachable || this.loading && !this.unavailable : this.unavailable; }
  // Not a host listener, which would run before the (click) of the application: preventDefault() there keeps the state.
  ngOnInit(): void { if (this.native && this.browser) this.destroyed.onDestroy(this.renderer.listen(this.element, 'click', (event: Event) => this.toggle(event))); }
  private toggle(event: Event): void {
    if (this.pressed === null || !this.pressedChange.observed || event.defaultPrevented) return;
    this.pressed = !this.pressed; this.changes.markForCheck(); this.pressedChange.emit(this.pressed);
  }
  ngDoCheck(): void {
    const { attributes, native } = this, link = !native, off = link && this.unavailable, loading = native && this.loading;
    if (link && this.loading) this.texts.ignored('loading', 'on a link');
    if (link && this.pressed !== null) this.texts.ignored('pressed', 'on a link');
    attributes.busy.set(loading ? 'true' : null);
    attributes.disabled.set(this.guarded ? 'true' : null);
    attributes.pressed.set(native && this.pressed !== null ? String(this.pressed) : null);
    attributes.role.set(off ? 'link' : null);
    attributes.tabindex.set(off ? this.reachable ? '0' : '-1' : null);
    attributes.target.set(link && this.external ? '_blank' : null);
    attributes.rel.set(link && this.external ? [this.authoredRel, 'noopener', 'noreferrer'].filter(Boolean).join(' ') : null);
    this.syncHref();
    if (loading === this.wasLoading) return;
    this.wasLoading = loading;
    const message = loading ? this.texts.need('loadingMessage', this.loadingMessage, 'loading is true') : null;
    if (message && this.browser) announce(message);
  }
  /** Again after the host bindings of the other directives on the anchor, which may write href in the same pass. */
  ngAfterViewChecked(): void { this.syncHref(); }
  // An unavailable link has no href. The value that the application last wrote is put back when the state ends.
  private syncHref(): void {
    if (this.native) return;
    const { element } = this;
    if (this.unavailable) { const href = element.getAttribute('href'); if (href !== null) { this.savedHref = href; this.renderer.removeAttribute(element, 'href'); } }
    else if (this.savedHref !== null) { if (!element.hasAttribute('href')) this.renderer.setAttribute(element, 'href', this.savedHref); this.savedHref = null; }
  }
}
