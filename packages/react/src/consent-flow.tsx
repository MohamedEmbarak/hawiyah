'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode, Ref, RefObject } from 'react';
import { announce } from '@hawiyah/core';
import type { ConsentStatus, FocusTarget } from '@hawiyah/core';
import { createConsentFocus, getConsentView, hasText, prepareAnnouncer, requireText, reserveConsentSpace } from '@hawiyah/core/internal';
import type { ConsentFocus } from '@hawiyah/core/internal';
import { Button } from './button.js';
import { text, useControllable, useControlRef } from './shared.js';

interface ConsentFlowBaseProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** How far saving the choice has come. Without it the component shows `successMessage` right after the choice; with it the application decides when. */
  status?: ConsentStatus;
  /** Said to screen readers while `status` is "loading". Required then. */
  loadingMessage?: string;
  /** Shown above the buttons, which work again, while `status` is "error". Required then. */
  errorMessage?: ReactNode;
  /** Where the focus goes when the region closes or leaves the page while the focus is in it. */
  finalFocus?: FocusTarget | RefObject<HTMLElement | null>;
}
/** `successMessage` replaces the question after the choice and should say what was chosen; `hideLabel` is the text of the button
 * that then closes the region. `undoLabel` is the text of the button rendered beside it with `onUndo`, which takes the choice
 * back: the question shows again. These two labels are read from the component alone, never from HawiyahProvider. */
export type ConsentFlowProps = ConsentFlowBaseProps
  & ({ successMessage?: undefined; hideLabel?: string } | { successMessage?: ReactNode; hideLabel: string })
  & ({ onUndo?: undefined; undoLabel?: string } | { onUndo?: () => void; undoLabel: string });

/** What a component hands over: its props, and what differs between the question and the settings. */
interface ConsentFlowOptions extends ConsentFlowBaseProps {
  successMessage?: ReactNode;
  hideLabel?: string | undefined;
  onUndo?: (() => void) | undefined;
  undoLabel?: string | undefined;
  ref: Ref<HTMLElement> | undefined;
  /** Settings stay after a choice that gets no message: they may stand on a page. */
  stays?: boolean;
  /** Runs before `onUndo`. */
  restore?: () => void;
}

/** Saving a choice about cookies, the message after it and the way back, for CookieConsent and CookiePreferences. */
export function useConsentFlow(component: string, { open: openProp, defaultOpen = true, onOpenChange, status: given, loadingMessage, successMessage, errorMessage, hideLabel, onUndo, undoLabel, finalFocus, ref, stays = false, restore }: ConsentFlowOptions) {
  const [open, setOpen] = useControllable(openProp, defaultOpen, onOpenChange);
  const [held, hold] = useState<'idle' | 'success'>('idle');
  const [pressed, setPressed] = useState<string | undefined>(undefined);
  // A region that opens again asks again.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) { setWasOpen(open); if (open) hold('idle'); }
  const status = given ?? held, saving = status === 'loading';
  // The message may depend on the choice, so it can still be missing when the button is pressed. The label is there before.
  const answers = hasText(successMessage) || hasText(hideLabel);
  const answered = status === 'success' && answers, view = getConsentView(open, status, answers, stays);

  const [region, assign] = useControlRef(ref), focus = useRef<ConsentFocus | undefined>(undefined), last = useRef(finalFocus);
  last.current = finalFocus;
  const target = () => last.current && 'current' in last.current ? last.current.current : last.current;
  useLayoutEffect(() => {
    const current = focus.current = createConsentFocus(region.current!, view), release = reserveConsentSpace(region.current!);
    return () => { release(); current.leave(target()); };
  }, []);
  useLayoutEffect(() => { focus.current?.follow(view, target()); }, [view]);
  const told = given !== undefined, loading = saving ? text(component, 'loadingMessage', loadingMessage, 'status is "loading"') : undefined;
  useEffect(() => { if (told) prepareAnnouncer(); }, [told]);
  useEffect(() => { if (loading) announce(loading); }, [loading]);

  const choose = (name: string, report: () => void) => {
    if (saving) return;
    focus.current?.pressed(); setPressed(name); report();
    if (given !== undefined) return;
    if (answers) hold('success'); else if (!stays) setOpen(false);
  };
  const undo = () => {
    focus.current?.pressed(); setPressed(undefined); restore?.();
    if (given === undefined) hold('idle');
    onUndo?.();
  };
  // An application that keeps the region open, as settings on a page may be, shows the question again.
  const hide = () => { focus.current?.pressed(); hold('idle'); setOpen(false); };
  const own = (name: string, value: string | undefined, when: string) => requireText(component, name, value, when) ? value : undefined;
  const parts = () => {
    const message = text(component, 'successMessage', successMessage, 'hideLabel is given'), undoText = onUndo && own('undoLabel', undoLabel, 'onUndo is given'), hideText = own('hideLabel', hideLabel, 'successMessage is given');
    return <>
      {message && <p className="hw-cookie-consent-message" tabIndex={-1}>{message}</p>}
      <div className="hw-button-group">{undoText && <Button variant="secondary" onClick={undo}>{undoText}</Button>}{hideText && <Button variant="secondary" onClick={hide}>{hideText}</Button>}</div>
    </>;
  };
  const error = status === 'error' ? text(component, 'errorMessage', errorMessage, 'status is "error"') : undefined;
  return {
    region: assign, saving, hidden: view === 'closed',
    /** Whether the message stands in the place of the question. The title stays then, hidden, because it names the region. */
    answered, answer: answered ? parts() : undefined,
    error: error && <p className="hw-error" role="alert">{error}</p>,
    /** The attributes of a button of the question: while the choice is being saved the pressed one says so, and none does anything. */
    button: (name: string, report: () => void) => ({ 'aria-busy': (saving && pressed === name) || undefined, 'aria-disabled': saving || undefined, onClick: () => choose(name, report) }),
    /** The same for a button that is no choice. */
    other: (report: () => void) => ({ 'aria-disabled': saving || undefined, onClick: () => { if (saving) return; focus.current?.pressed(); report(); } }),
  };
}
