import { useEffect, useReducer, useRef } from 'react';
import type { RefObject } from 'react';
import { observeFormReset } from '@hawiyah/core';
import type { FormResetObserver } from '@hawiyah/core';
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
