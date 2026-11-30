import { DestroyRef, Injectable, effect, inject, signal, untracked } from '@angular/core';
import { LandingState } from './state';

/** Time each command of the round stays in view, in milliseconds. */
export const ROTATION_PERIOD = 3000;

/** Share of the lead block that must be inside the viewport for the rotation to run. */
export const ROTATION_VISIBLE_RATIO = 0.5;

export type RotationHold = 'pointer' | 'focus';

/**
 * The state of the progress indicator of the current step. run names one stretch of
 * time during which the step timer runs (a new one each time the timer starts, so the
 * indicator starts again from the time already spent); from is that time, in
 * milliseconds, when the stretch began; running is false while the step is held or
 * paused, and the indicator then stands still.
 */
export interface RotationProgress {
  readonly run: number;
  readonly from: number;
  readonly running: boolean;
}

/**
 * Drives the one round of the lead commands (LandingState.startRotation and
 * advanceRotation) in the browser. attach() is called from afterNextRender, so the
 * server render creates no observer and no timer. The round starts when at least
 * half of the block is inside the viewport and the document is visible; each step
 * waits ROTATION_PERIOD while the block stays in view, the document stays visible,
 * the round is running and neither the pointer nor the focus is inside the block.
 * Any of these ending clears the timer and keeps the time the step has left; when
 * all hold again, the step continues for that time only. progress reports the same
 * time to the indicator of the lead, so the indicator and the timer stay in step.
 * Under reduced motion the rotation is stopped before it starts.
 */
@Injectable()
export class LandingRotation {
  private readonly state = inject(LandingState);
  private timer: ReturnType<typeof setTimeout> | null = null;
  /** Time the current step has left, in milliseconds. */
  private remaining = ROTATION_PERIOD;
  /** Date.now() when the timer last started. */
  private startedAt = 0;
  private runs = 0;
  private attached = false;
  private block: HTMLElement | null = null;
  private inView = false;
  private documentVisible = false;
  private readonly holds = new Set<RotationHold>();
  private readonly cleanups: (() => void)[] = [];

  /** The progress of the current step; null outside the round (and in the server render). */
  readonly progress = signal<RotationProgress | null>(null);

  constructor() {
    effect(() => {
      this.state.rotation();
      untracked(() => {
        if (!this.state.rotationControl()) this.releaseFocus();
        this.sync();
      });
    });
    inject(DestroyRef).onDestroy(() => this.detach());
  }

  /** Starts observing the block; browser only, once. */
  attach(block: HTMLElement): void {
    const doc = block.ownerDocument;
    const view = doc.defaultView;
    if (this.attached || !view) return;
    this.attached = true;
    this.block = block;

    const motion = typeof view.matchMedia === 'function' ? view.matchMedia('(prefers-reduced-motion: reduce)') : null;
    if (motion?.matches) {
      this.state.stopRotation();
      return;
    }
    if (motion) {
      const onMotion = (event: MediaQueryListEvent) => {
        if (event.matches) this.state.stopRotation();
      };
      motion.addEventListener('change', onMotion);
      this.cleanups.push(() => motion.removeEventListener('change', onMotion));
    }

    this.documentVisible = doc.visibilityState !== 'hidden';
    const onVisibility = () => {
      this.documentVisible = doc.visibilityState !== 'hidden';
      this.sync();
    };
    doc.addEventListener('visibilitychange', onVisibility);
    this.cleanups.push(() => doc.removeEventListener('visibilitychange', onVisibility));

    const Observer = view.IntersectionObserver;
    if (typeof Observer === 'function') {
      const observer = new Observer(
        (entries) => {
          for (const entry of entries) this.inView = entry.isIntersecting && entry.intersectionRatio >= ROTATION_VISIBLE_RATIO - 0.001;
          this.sync();
        },
        { threshold: [0, ROTATION_VISIBLE_RATIO, 1] },
      );
      observer.observe(block);
      this.cleanups.push(() => observer.disconnect());
    } else {
      this.inView = true;
    }
    this.sync();
  }

  /** The pointer or the focus entered (true) or left (false) the block. */
  hold(kind: RotationHold, on: boolean): void {
    if (on) this.holds.add(kind);
    else this.holds.delete(kind);
    this.sync();
  }

  /** The pause button: pauses a running round, resumes a paused one. */
  toggle(): void {
    if (this.state.rotation() === 'running') this.state.pauseRotation();
    else this.state.resumeRotation();
  }

  /** Whether a step timer exists (for tests). */
  get pending(): boolean {
    return this.timer !== null;
  }

  private sync(): void {
    if (!this.attached) return;
    const ready = this.inView && this.documentVisible;
    if (ready && this.state.rotation() === 'idle') this.state.startRotation();
    const run = ready && this.holds.size === 0 && this.state.rotation() === 'running';
    if (run && this.timer === null) {
      this.startedAt = Date.now();
      this.timer = setTimeout(() => {
        this.timer = null;
        this.remaining = ROTATION_PERIOD;
        this.state.advanceRotation();
        // The last step ends the round: the pause button is about to become inert.
        if (!this.state.rotationControl()) this.releaseFocus();
        this.sync();
      }, this.remaining);
      this.runs += 1;
      this.progress.set({ run: this.runs, from: ROTATION_PERIOD - this.remaining, running: true });
    } else if (!run && this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
      this.remaining = Math.max(0, this.remaining - (Date.now() - this.startedAt));
    }
    if (!this.state.rotationControl()) {
      // Outside the round: no indicator, and a later round would start a full step.
      this.remaining = ROTATION_PERIOD;
      this.progress.set(null);
    } else if (!run) {
      // Held or paused: the indicator of the current stretch stands still where it is.
      const current = this.progress();
      if (!current) {
        this.runs += 1;
        this.progress.set({ run: this.runs, from: ROTATION_PERIOD - this.remaining, running: false });
      } else if (current.running) {
        this.progress.set({ ...current, running: false });
      }
    }
  }

  /**
   * Before the pause button becomes inert and hidden, focus that a pointer left on
   * it moves to the selector's radio of the framework shown (checked once the view
   * is updated), so it does not fall back to the start of the document.
   */
  private releaseFocus(): void {
    const block = this.block;
    const active = block?.ownerDocument.activeElement;
    if (!block || !active || !block.contains(active) || !active.closest('.pause')) return;
    const shown = this.state.shown();
    const radios = Array.from(block.querySelectorAll<HTMLInputElement>('input[type="radio"]'));
    (radios.find((radio) => radio.value === shown) ?? radios.find((radio) => radio.checked))?.focus();
  }

  private detach(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    this.progress.set(null);
    this.cleanups.splice(0).forEach((cleanup) => cleanup());
    this.attached = false;
    this.block = null;
  }
}
