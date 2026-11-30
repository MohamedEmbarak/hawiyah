import { Component, DestroyRef, ElementRef, afterNextRender, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { HwButtonDirective, HwDividerComponent, HwLinkDirective, HwToggleGroupComponent } from '@hawiyah/angular';
import { buildInfo } from '../../core/build-info';
import { page } from '../../core/links';
import { LocaleService } from '../../core/locale';
import { dirOf, pick, type Lang } from '../../i18n/text';
import { LandingCommand } from './command';
import { landingTexts } from './i18n';
import { LandingRotation, ROTATION_PERIOD, type RotationProgress } from './rotation';
import { DEFAULT_MANAGER, FRAMEWORK_LABELS, INSTALL, LandingState, longestCommand } from './state';

/** The id of the progress line's animation (document.getAnimations() lists it). */
export const PROGRESS_ANIMATION = 'guide-rotation-progress';

/**
 * Section 1: the statement in the page language with the subheadline and the one
 * primary action, a spine, the install block and the statement in the other language.
 * From 48em the page-language column holds the statement and, below it, the install
 * block, on one start edge; the spine and the other-language statement span both
 * rows. The DOM order is the reading order on narrow screens. The install block holds
 * a framework selector, the timing of the rotation (a progress line and the pause
 * button, beside the selector when the block is at least 32rem wide, otherwise in the
 * space between the selector and the listing) and the command of the selected
 * framework for the current package manager; the listing keeps the height of the
 * longest command of all package managers. Once hydrated and in view, the block
 * shows each framework's command in turn, one round (LandingRotation); the progress
 * line fills over each step as the step timer runs and stands still while the step
 * is held or paused. Without
 * JavaScript (@media (scripting: none)) the selector and the listing are replaced by
 * the list of all four commands; the prerendered markup is the hydrated markup, so
 * nothing is removed or skipped.
 */
@Component({
  selector: 'guide-landing-lead',
  imports: [HwButtonDirective, HwDividerComponent, HwLinkDirective, HwToggleGroupComponent, LandingCommand],
  template: `<section class="lead" aria-labelledby="lead-title"><div class="say"><h1 id="lead-title" tabindex="-1" class="hw-type" data-scale="display-sm">@for (p of t().lead.phrases; track $index) {{{ $first ? '' : ' ' }}<span class="phrase">{{ p }}</span>}</h1><p class="hw-type" data-scale="body-lg" data-tone="muted">{{ t().lead.body(count) }}</p><p class="action"><a hwButton variant="primary" [href]="startHref()">{{ t().lead.primary }}</a></p></div><span class="spine" aria-hidden="true"><hw-divider orientation="vertical" /></span><div class="install"><div #block class="rotator" (pointerenter)="rotation.hold('pointer', true)" (pointerleave)="rotation.hold('pointer', false)" (focusin)="focusEntered($event)" (focusout)="focusLeft($event)" (click)="clicked($event)"><p class="hw-sr-only">{{ t().lead.commandLabel }}</p><div class="bar"><div class="choice"><hw-toggle-group controlId="lead-framework" labelHidden [label]="t().lead.frameworkLabel" [options]="frameworkOptions" [value]="state.shown()" [disabled]="!live()" (valueChange)="state.chooseFramework($any($event))" /></div><div class="timing"><span class="progress" aria-hidden="true" [class.off]="!state.rotationControl()"><span #fill class="fill"></span></span><span class="pause" [class.off]="!state.rotationControl()"><button hwButton variant="ghost" size="sm" type="button" [attr.inert]="state.rotationControl() ? null : ''" [attr.aria-label]="paused() ? t().lead.resumeLabel : t().lead.pauseLabel" (click)="rotation.toggle()"><span class="labels" aria-hidden="true"><span [class.off]="paused()">{{ t().lead.pause }}</span><span [class.off]="!paused()">{{ t().lead.resume }}</span></span></button></span></div></div><guide-landing-command [text]="state.leadCommand()" [reserve]="reserve" [title]="t().code.terminal" [live]="state.leadChanged()" /></div><div class="all" role="group" aria-labelledby="lead-all-title"><p id="lead-all-title" class="hw-type" data-scale="body-sm">{{ t().lead.allCommands }}</p><dl>@for (fw of frameworks; track fw) {<div class="entry"><dt class="hw-type" data-scale="body-sm">{{ labels[fw] }}</dt><dd><code class="hw-code" dir="ltr" translate="no">{{ allCommands[fw] }}</code></dd></div>}</dl></div><div class="notes"><p class="hw-type" data-scale="body-sm" data-tone="muted">{{ t().lead.version(pin) }} {{ t().lead.renderedBy }} <span class="chip"><code class="hw-code" dir="ltr">&#64;hawiyah/angular {{ pin }}</code></span></p><p class="hw-type" data-scale="body-sm"><a hwLink [href]="complianceHref()">{{ t().lead.complianceLink }}</a></p></div></div><div class="say" [attr.lang]="other()" [attr.dir]="otherDir()"><p class="hw-type" data-scale="display-sm">@for (p of o().lead.phrases; track $index) {{{ $first ? '' : ' ' }}<span class="phrase">{{ p }}</span>}</p><p class="hw-type" data-scale="body-lg" data-tone="muted">{{ o().lead.body(count) }}</p></div></section>`,
  styleUrl: './lead.css',
})
export class LandingLead {
  protected readonly state = inject(LandingState);
  protected readonly rotation = inject(LandingRotation);
  private readonly lang = inject(LocaleService).lang;
  private readonly block = viewChild.required<ElementRef<HTMLElement>>('block');
  private readonly fill = viewChild<ElementRef<HTMLElement>>('fill');
  /** The animation of the progress line, and the stretch of the step timer it shows. */
  private progressAnimation: Animation | null = null;
  private progressRun = 0;
  protected readonly pin = buildInfo.pin;
  protected readonly t = computed(() => pick(landingTexts, this.lang()));
  protected readonly other = computed<Lang>(() => (this.lang() === 'ar' ? 'en' : 'ar'));
  protected readonly otherDir = computed(() => dirOf(this.other()));
  protected readonly o = computed(() => pick(landingTexts, this.other()));
  /** The one primary action: the getting started guide in the page language. */
  protected readonly startHref = computed(() => page(this.lang(), 'guides/getting-started'));
  /** The compliance section of this page (base-relative, as the router writes in-page links). */
  protected readonly complianceHref = computed(() => `${page(this.lang())}#compliance`);
  protected readonly count = INSTALL.componentCount;
  protected readonly frameworks = INSTALL.frameworks;
  protected readonly labels = FRAMEWORK_LABELS;
  protected readonly frameworkOptions = INSTALL.frameworks.map((fw) => ({ value: fw, label: FRAMEWORK_LABELS[fw] }));
  /** The list without JavaScript shows the commands of the default package manager. */
  protected readonly allCommands = INSTALL.commands[DEFAULT_MANAGER];
  /** The longest command of all package managers, so a change of manager keeps the height too. */
  protected readonly reserve = INSTALL.managers.map(longestCommand).reduce((a, b) => (b.length > a.length ? b : a));
  protected readonly paused = computed(() => this.state.rotation() === 'paused');

  /**
   * The application runs in the browser: the selector works. Until then (in the
   * prerendered page, and for good when the script bundle failed to load) it is
   * disabled, so it is never shown as working when it cannot.
   */
  protected readonly live = signal(false);

  constructor() {
    afterNextRender(() => {
      this.live.set(true);
      this.rotation.attach(this.block().nativeElement);
    });
    effect(() => {
      const progress = this.rotation.progress();
      const fill = this.fill()?.nativeElement ?? null;
      untracked(() => this.drawProgress(fill, progress));
    });
    inject(DestroyRef).onDestroy(() => this.drawProgress(null, null));
  }

  /**
   * The progress line follows the step timer of LandingRotation: one linear animation
   * over ROTATION_PERIOD per step, set to the time the step has already spent each
   * time the timer starts (so it continues where it stood after a hold or a pause),
   * paused while the timer is held, and removed outside the round. It exists only
   * while the round runs, which never happens under reduced motion or on the server.
   */
  private drawProgress(fill: HTMLElement | null, progress: RotationProgress | null): void {
    if (!fill || !progress || typeof fill.animate !== 'function') {
      this.progressAnimation?.cancel();
      this.progressAnimation = null;
      this.progressRun = 0;
      return;
    }
    if (!this.progressAnimation) {
      this.progressAnimation = fill.animate([{ inlineSize: '0%' }, { inlineSize: '100%' }], { duration: ROTATION_PERIOD, easing: 'linear', fill: 'both', id: PROGRESS_ANIMATION });
    }
    if (progress.run !== this.progressRun) {
      this.progressRun = progress.run;
      this.progressAnimation.currentTime = progress.from;
    }
    if (progress.running) this.progressAnimation.play();
    else this.progressAnimation.pause();
  }

  /**
   * Keyboard focus inside the block holds the rotation. Focus that a pointer click
   * gives (no :focus-visible) does not: the pointer hold covers it, and a click on
   * Resume must not be held once the pointer has left.
   */
  protected focusEntered(event: FocusEvent): void {
    const target = event.target;
    this.rotation.hold('focus', target instanceof Element && target.matches(':focus-visible'));
  }

  /** Focus left the block only when it moved outside it. */
  protected focusLeft(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (next instanceof Node && this.block().nativeElement.contains(next)) return;
    this.rotation.hold('focus', false);
  }

  /** Copying the command is a reader action: the rotation stops for good. */
  protected clicked(event: Event): void {
    const target = event.target;
    if (target instanceof Element && target.closest('hw-copy-button')) this.state.stopRotation();
  }
}
