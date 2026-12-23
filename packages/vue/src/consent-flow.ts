import { computed, h, onBeforeUnmount, onMounted, onUpdated, ref, watch } from 'vue';
import type { PropType } from 'vue';
import { announce } from '@hawiyah/core';
import type { ConsentStatus, FocusTarget } from '@hawiyah/core';
import { createConsentFocus, getConsentView, hasText, prepareAnnouncer, requireText, reserveConsentSpace } from '@hawiyah/core/internal';
import type { ConsentFocus } from '@hawiyah/core/internal';
import { Button } from './button.js';
import { listener, listens, needText, useSettings, useValue } from './shared.js';

/** The props of CookieConsent and CookiePreferences for saving a choice, the message after it and the way back. */
export const consentFlowProps = {
  open: { type: Boolean, default: undefined },
  defaultOpen: { type: Boolean, default: true },
  /** How far saving the choice has come. Without it the component shows `successMessage` right after the choice; with it the application decides when. */
  status: String as PropType<ConsentStatus>,
  /** Said to screen readers while `status` is "loading". Required then. */
  loadingMessage: String,
  /** Replaces the question after the choice. It should say what was chosen. */
  successMessage: String,
  /** Shown above the buttons, which work again, while `status` is "error". Required then. */
  errorMessage: String,
  /** Text of the button that closes the region after the choice. Required with `successMessage`, and read from the component alone. */
  hideLabel: String,
  /** Text of the button that takes the choice back, so that the question shows again. It is rendered while @undo is bound, required then, and read from the component alone. */
  undoLabel: String,
  onUndo: listener<[]>(),
  /** Where the focus goes when the region closes or leaves the page while the focus is in it. */
  finalFocus: [Object, Function] as PropType<FocusTarget>,
} as const;
interface ConsentFlowProps {
  readonly open?: boolean; readonly defaultOpen: boolean; readonly status?: ConsentStatus; readonly loadingMessage?: string; readonly successMessage?: string;
  readonly errorMessage?: string; readonly hideLabel?: string; readonly undoLabel?: string; readonly onUndo?: unknown; readonly finalFocus?: FocusTarget;
}

/** Saving a choice about cookies, the message after it and the way back. `stays`: settings stay after a choice that gets no
 * message, because they may stand on a page. `restore` runs before `undo` is emitted. */
export function useConsentFlow(component: string, props: ConsentFlowProps, emit: (event: 'update:open', open: boolean) => void, { stays = false, restore }: { stays?: boolean; restore?: () => void } = {}) {
  const model = useValue(() => props.open, props.defaultOpen, open => emit('update:open', open));
  const region = ref<HTMLElement>(), held = ref<'idle' | 'success'>('idle'), pressed = ref<string>(), settings = useSettings();
  const status = computed(() => props.status ?? held.value), saving = computed(() => status.value === 'loading');
  // The message may depend on the choice, so it can still be missing when the button is pressed. The label is there before.
  const answers = () => hasText(props.successMessage) || hasText(props.hideLabel);
  const answered = computed(() => status.value === 'success' && answers());
  const view = computed(() => getConsentView(model.value.value, status.value, answers(), stays));
  // A region that opens again asks again.
  watch(model.value, open => { if (open) held.value = 'idle'; });

  let focus: ConsentFocus | undefined, release: (() => void) | undefined;
  onMounted(() => { focus = createConsentFocus(region.value!, view.value); release = reserveConsentSpace(region.value!); if (props.status !== undefined) prepareAnnouncer(); });
  onUpdated(() => focus?.follow(view.value, props.finalFocus));
  onBeforeUnmount(() => { release?.(); focus?.leave(props.finalFocus); });
  watch(saving, now => { const message = now && needText(component, 'loadingMessage', props.loadingMessage, 'status is "loading"', settings); if (message) announce(message); });

  const choose = (name: string, report: () => void) => {
    if (saving.value) return;
    focus?.pressed(); pressed.value = name; report();
    if (props.status !== undefined) return;
    if (answers()) held.value = 'success'; else if (!stays) model.set(false);
  };
  const undo = () => {
    focus?.pressed(); pressed.value = undefined; restore?.(); held.value = 'idle';
    (emit as (event: string) => void)('undo');
  };
  // An application that keeps the region open, as settings on a page may be, shows the question again.
  const hide = () => { focus?.pressed(); held.value = 'idle'; model.set(false); };
  const own = (name: 'hideLabel' | 'undoLabel', when: string) => requireText(component, name, props[name], when) ? props[name] : undefined;
  return {
    region, saving: () => saving.value, hidden: () => view.value === 'closed',
    /** Whether the message stands in the place of the question. The title stays then, hidden, because it names the region. */
    answered: () => answered.value,
    answer() {
      const message = needText(component, 'successMessage', props.successMessage, 'hideLabel is given');
      const undoText = listens(props.onUndo) && own('undoLabel', 'an undo listener is bound'), hideText = own('hideLabel', 'successMessage is given');
      return [
        message && h('p', { key: 'message', class: 'hw-cookie-consent-message', tabindex: -1 }, message),
        h('div', { key: 'answer', class: 'hw-button-group' }, [undoText && h(Button, { variant: 'secondary', onClick: undo }, () => undoText), hideText && h(Button, { variant: 'secondary', onClick: hide }, () => hideText)]),
      ];
    },
    error() {
      const message = status.value === 'error' && needText(component, 'errorMessage', props.errorMessage, 'status is "error"');
      return message && h('p', { key: 'error', class: 'hw-error', role: 'alert' }, message);
    },
    /** The attributes of a button of the question: while the choice is being saved the pressed one says so, and none does anything. */
    button: (name: string, report: () => void) => ({ 'aria-busy': (saving.value && pressed.value === name) || undefined, 'aria-disabled': saving.value || undefined, onClick: () => choose(name, report) }),
    /** The same for a button that is no choice. */
    other: (report: () => void) => ({ 'aria-disabled': saving.value || undefined, onClick: () => { if (saving.value) return; focus?.pressed(); report(); } }),
  };
}
