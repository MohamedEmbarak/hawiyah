'use client';
import { useEffect, useReducer, useRef } from 'react';
import type { RefObject } from 'react';
import { observeFormReset } from '@hawiyah/core';
import type { FormResetObserver } from '@hawiyah/core';
import { observeFieldFocus, observeRequiredMessage } from '@hawiyah/core/internal';
import type { FieldFocusHandlers } from '@hawiyah/core/internal';
/** Runs `reset` after a native reset of the control's form has been applied, then renders the component once more,
 * so that controlled props are written to the DOM again. Attached after mount; nothing runs on the server. */
export function useFormReset(node: RefObject<Element | null>, reset?: () => void) {
  const latest = useRef(reset); latest.current = reset;
  const [, rerender] = useReducer((count: number) => count + 1, 0);
  const attached = useRef<{ element: Element | null; observer?: FormResetObserver }>({ element: null });
  // Every render: the control is a new element once its first label, error or step button puts it into a wrapper.
  useEffect(() => {
    const element = node.current;
    if (element === attached.current.element) return;
    attached.current.observer?.destroy();
    attached.current = { element, observer: element ? observeFormReset(element, () => { latest.current?.(); rerender(); }) : undefined };
  });
  useEffect(() => () => { attached.current.observer?.destroy(); attached.current = { element: null }; }, []);
}
/** Gives the native inputs in `group` the application's words for a missing answer while there are some (core
 * `observeRequiredMessage`). It is called before `useFailedSubmission`, which reads the validity of the same render. */
export function useRequiredMessage(group: RefObject<HTMLElement | null>, message: string | undefined) {
  const latest = useRef(message); latest.current = message;
  const observer = useRef<ReturnType<typeof observeRequiredMessage> | undefined>(undefined);
  useEffect(() => {
    if (!group.current) return;
    const current = observer.current = observeRequiredMessage(group.current.getElementsByTagName('input'), () => latest.current);
    return () => current.destroy();
  }, [group]);
  useEffect(() => observer.current?.refresh());
}
/** Calls the handlers of the last render when focus came into `node` or left it (core `observeFieldFocus`). */
export function useFieldFocus(node: RefObject<HTMLElement | null>, handlers: FieldFocusHandlers) {
  const latest = useRef(handlers); latest.current = handlers;
  useEffect(() => {
    const element = node.current;
    if (!element) return;
    const observer = observeFieldFocus(element, { enter: () => latest.current.enter?.(), leave: () => latest.current.leave?.() });
    return () => observer.destroy();
  }, [node]);
}
