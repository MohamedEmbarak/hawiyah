import { afterNextRender, booleanAttribute, ChangeDetectorRef, Directive, ElementRef, EventEmitter, inject, Injector, Input, Output, signal } from '@angular/core';
import type { AfterViewChecked, OnDestroy } from '@angular/core';
import { toneIcons } from '@hawiyah/core';
import type { CloseRequest, ContentMount, FocusTarget, IconName } from '@hawiyah/core';
import { createCleanup, createModal } from '@hawiyah/core/internal';
import type { Modal } from '@hawiyah/core/internal';
import { OverlayContent } from './content-mount';
import { injectIsBrowser } from './platform';

/** The attributes by which a dialog refers to the parts that name and describe it. */
export type DialogReference = 'aria-labelledby' | 'aria-describedby';
const elementOf = <T>(target: T | ElementRef<HTMLElement>): T | HTMLElement => target instanceof ElementRef ? target.nativeElement : target;

export type DialogTone = keyof typeof toneIcons;
/** The icon in the header of a dialog: the one that was asked for, or the one of its tone. */
export const dialogGlyph = (icon: IconName | false | undefined, tone: DialogTone | undefined): IconName | false | undefined => icon ?? (tone && toneIcons[tone]);

/** What every dialog of the library does: hw-dialog, hw-drawer, the directives on an authored dialog and hw-confirm-dialog are
 * made of it, and a part finds the dialog around it under this token. Core `createModal` holds the behaviour.
 * Internal: not exported from public-api.ts. */
@Directive()
export abstract class HwModalDirective implements AfterViewChecked, OnDestroy {
  @Input({transform: booleanAttribute}) open = false;
  /** What takes the focus on every opening: `'title'`, an element, a reference to one, or a function that returns one. Without
   * it the browser follows an `autofocus` attribute of the content, else it takes the first control. */
  @Input() initialFocus?: 'title' | FocusTarget | ElementRef<HTMLElement>;
  /** What takes the focus after closing, in place of the element that opened the dialog. A function is called when the state
   * has changed, so it can return the button of the next row. */
  @Input() finalFocus?: FocusTarget | ElementRef<HTMLElement>;
  @Output() readonly openChange = new EventEmitter<boolean>();
  /** The movement of opening or closing has ended; carries the state that was reached. */
  @Output() readonly openChangeCompleted = new EventEmitter<boolean>();
  // Each subclass offers some of these as inputs. The base decides nothing about them.
  /** @internal */ closeOnBackdrop = true;
  /** @internal */ closeOnEscape = true;
  /** @internal */ tone?: DialogTone;
  /** @internal */ side?: string;
  /** @internal */ narrowLayout?: string;
  /** @internal */ mount: ContentMount = 'all';
  /** @internal Whether a finger can push the dialog over the lower edge, so that its header shows a bar for it. */
  get handle(): boolean { return this.closeOnBackdrop && (this.side === 'bottom' || this.narrowLayout === 'sheet'); }

  /** @internal The templates that the application gives for the content. */
  readonly lazy = new OverlayContent(this, () => this.component, () => this.close());

  protected abstract readonly native: HTMLDialogElement;
  /** The name of the component in the warnings of core. */
  protected abstract readonly component: string;
  /** @internal Whether the application writes the parts of the dialog itself. */
  readonly composed: boolean = false;
  /** @internal For a header that the application writes: its view is one of its own, which only a signal renders again. */
  readonly look = signal<{tone: DialogTone | undefined; handle: boolean}>({tone: undefined, handle: false}, {equal: (a, b) => a.tone === b.tone && a.handle === b.handle});
  /** The ids of the parts that name and describe the dialog. */
  protected readonly parts = signal<Readonly<Record<DialogReference, readonly string[]>>>({'aria-labelledby': [], 'aria-describedby': []});
  private readonly browser = injectIsBrowser(); private readonly injector = inject(Injector); private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly scope = createCleanup(); private modal?: Modal;
  /** The state that the native dialog was last told. */
  private told = false;

  /** Opens the dialog and reports it; focus returns to `trigger`, or to the element that had it, when the dialog closes. */
  show(trigger?: HTMLElement): void {
    const opened = !this.open, modal = this.start(); this.open = true;
    if (modal && trigger) modal.opener = trigger;
    this.follow(true);
    if (opened) { this.openChange.emit(true); this.changeDetector.markForCheck(); }
  }
  /** Closes the dialog without a close request: the application has decided. `value` becomes the `returnValue` of the native dialog. */
  close(value = ''): void {
    if (this.browser && this.native.open) this.native.close(value);
    this.finishClose();
  }
  /** @internal A close button was used: the application can refuse. */
  requestClose(event: Event): void { this.modal?.requestClose('close-button', event); }
  /** @internal Lets the dialog refer to a part by its id until the returned function is called. */
  refer(attribute: DialogReference, id: string): () => void {
    const change = (edit: (ids: readonly string[]) => readonly string[]) => { this.parts.update(parts => ({...parts, [attribute]: edit(parts[attribute])})); this.writeReferences(); };
    change(ids => [...ids, id]);
    return () => change(ids => ids.filter((_, index) => index !== ids.indexOf(id)));
  }
  /** Writes the ids of the parts where no template does. */
  protected writeReferences(): void {}
  /** Asks the application before a way out is used. */
  protected askToClose(_request: CloseRequest): void {}
  /** The native dialog has closed. */
  protected reportClosed(_returnValue: string): void {}
  /** The dialog has closed, whoever closed it. */
  protected hidden(): void {}
  /** What takes the first focus when the application names nothing. */
  protected defaultFocus(): HTMLElement | null { return null; }
  protected get focusAfter() { return this.finalFocus; }
  /** Whether the native dialog is open. */
  protected get isShown(): boolean { return this.browser && this.native.open; }
  /** Opens the dialog and reports it, but after the next rendering, which brings its content. */
  protected openLater(): void { this.open = true; this.openChange.emit(true); this.changeDetector.markForCheck(); }

  /** The content of the same pass is rendered by now, so what takes the first focus is there. */
  ngAfterViewChecked(): void { this.follow(); this.modal?.refresh(); }
  ngOnDestroy(): void { this.scope.destroy(); }

  private start(): Modal | undefined {
    if (this.modal || !this.browser) return this.modal;
    const { native, scope } = this;
    const modal = this.modal = createModal(native, () => ({
      component: this.component, closeOnBackdrop: this.closeOnBackdrop, closeOnEscape: this.closeOnEscape,
      initialFocus: elementOf(this.initialFocus), defaultFocus: () => this.defaultFocus(), finalFocus: elementOf(this.focusAfter),
      onCloseRequest: request => this.askToClose(request), onClose: () => this.close(), onOpenChangeComplete: open => { if (!open) this.lazy.left(); this.openChangeCompleted.emit(open); },
    }));
    scope.add(() => modal.destroy());
    // Not in the template: the listeners of the application on the same dialog come first and can prevent the event.
    scope.listen(native, 'cancel', event => { modal.cancel(event); });
    scope.listen(native, 'close', event => this.nativeClosed(event));
    scope.listen(native, 'pointerdown', event => modal.pointerDown(event as PointerEvent));
    scope.listen(native, 'pointercancel', () => modal.pointerCancel());
    scope.listen(native, 'click', event => modal.click(event as MouseEvent));
    return modal;
  }
  /** Lets the native dialog follow the state. `decided` stands for a method that was called: a dialog that the browser or the
   * application has closed opens again for it, but not for a rendering that comes before the native event of that closing. */
  private follow(decided = false): void {
    const modal = this.start();
    if (!modal || this.open === this.told && !(decided && this.open && !this.native.open)) return;
    // Content that a component around it puts into the page later cannot open yet.
    if (this.open && !this.native.isConnected) { afterNextRender(() => { if (this.native.isConnected) this.follow(true); }, {injector: this.injector}); return; }
    if (this.open) this.lazy.opened();
    this.told = this.open; modal.sync(this.open);
    if (!this.open) this.hidden();
  }
  /** The native event comes in a later task: a dialog that is open again by then has not closed, and one that was closed here
   * may be about to open again. */
  private nativeClosed(event: Event): void {
    if (event.target !== this.native || this.native.open) return;
    if (this.modal!.closed(event)) this.finishClose();
    this.reportClosed(this.native.returnValue ?? ''); this.changeDetector.markForCheck();
  }
  /** Only a dialog that was open until now has news for the application: a close that it bound itself is not reported back. */
  private finishClose(): void {
    if (this.open) { this.open = false; this.openChange.emit(false); this.changeDetector.markForCheck(); }
    this.follow(true);
  }
}

/** What hw-dialog, hw-drawer and the directives on an authored dialog take beside that.
 * Internal: not exported from public-api.ts. */
@Directive()
export abstract class HwDialogBaseDirective extends HwModalDirective {
  /** Whether a press beside the dialog closes it. */
  @Input({transform: booleanAttribute}) override closeOnBackdrop = true;
  /** Whether Escape and the Back gesture close it. */
  @Input({transform: booleanAttribute}) override closeOnEscape = true;
  /** Width of a dialog or of a drawer at the side, and height of a drawer at the lower edge; `md` without it. `full` is the
   * whole window. The properties `--hw-dialog-inline-size` and `--hw-drawer-inline-size` set a width of your own. */
  @Input() size?: 'sm' | 'md' | 'lg' | 'full';
  /** Kind of message: the header shows its icon in its colour. Say the kind in the title or the text as well. */
  @Input() override tone?: DialogTone;
  /** When `<ng-template hwDialogContent>` is rendered: `all` from the start, `visited` with the first opening, after which it
   * stays with what the reader typed, and `active` only while the dialog is open. Other content is always there. */
  @Input() override mount: ContentMount = 'all';
  /** Before Escape, a press beside the dialog, a close button or a swipe closes it. `$event.preventDefault()` keeps it open. */
  @Output() readonly closeRequest = new EventEmitter<CloseRequest>();
  /** The dialog closed; carries the `returnValue` of the native dialog. */
  @Output() readonly closed = new EventEmitter<string>();
  protected override askToClose(request: CloseRequest): void { this.closeRequest.emit(request); }
  protected override reportClosed(returnValue: string): void { this.closed.emit(returnValue); }
}

/** The dialog around a part. Call it in an injection context. */
export function injectModal(part: string): HwModalDirective {
  const modal = inject(HwModalDirective, {optional: true});
  if (!modal) throw new Error(`Hawiyah: ${part} has to stand inside dialog[hwDialogRoot] or dialog[hwDrawerRoot].`);
  return modal;
}
