export interface NumberStepRules {
  min?: number | string | null;
  max?: number | string | null;
  step?: number | string | null;
}

const bound = (value: number | string | null | undefined): number | undefined => {
  const number = value === null || value === undefined || value === '' ? NaN : Number(value);
  return Number.isFinite(number) ? number : undefined;
};
const anyStep = (step: number | string | null | undefined): boolean => typeof step === 'string' && step.trim().toLowerCase() === 'any';
/** Decimal places of a finite number, also in exponent notation. */
function places(value: number): number {
  const [digits = '', exponent = '0'] = String(value).split('e');
  return Math.max(0, (digits.split('.')[1]?.length ?? 0) - Number(exponent));
}

/** Whether a step in this direction would leave the value where it is. An empty field has no limit. The bounds
 * are read as the native input reads them: the values allowed by `step` are counted from `min`, or from 0. */
export function isNumberStepLimit(value: number | null | undefined, direction: 'up' | 'down', rules: NumberStepRules = {}): boolean {
  if (value === null || value === undefined || Number.isNaN(value)) return false;
  const min = bound(rules.min), limit = direction === 'up' ? bound(rules.max) : min;
  if (limit === undefined) return false;
  if (direction === 'up' ? value >= limit : value <= limit) return true;
  const given = bound(rules.step), step = given !== undefined && given > 0 ? given : 1, base = min ?? 0;
  if (anyStep(rules.step)) return false;
  // Whole numbers of the smallest decimal place in use: 0.1 + 0.2 must not decide whether a button is available.
  const scale = 10 ** Math.min(12, Math.max(places(value), places(base), places(step), places(limit)));
  const whole = (number: number) => Math.round(number * scale);
  const offset = (whole(value) - whole(base)) / whole(step);
  const next = direction === 'up' ? Math.floor(offset) + 1 : Math.ceil(offset) - 1;
  const target = whole(base) + next * whole(step);
  return direction === 'up' ? target > whole(limit) : target < whole(limit);
}

/** One activation of a step button of a number field: the native `stepUp()` or `stepDown()`, then the `input` and
 * `change` events of a value the reader changed. An empty field, or one that holds text that is not a number yet,
 * starts from `min`, or from 0. Nothing happens on a disabled or read-only input, or at a limit. */
export function stepNumberInput(input: HTMLInputElement, direction: 'up' | 'down'): boolean {
  if (input.readOnly || input.matches(':disabled, [aria-disabled="true"]') || isNumberStepLimit(input.valueAsNumber, direction, input)) return false;
  const before = input.value, max = bound(input.max), min = bound(input.min);
  // valueAsNumber, not value: React tracks assignments to `value` and would then ignore the event below.
  if (before === '') input.valueAsNumber = min ?? Math.min(0, max ?? 0);
  else if (!anyStep(input.step)) { if (direction === 'up') input.stepUp(); else input.stepDown(); }
  else {
    // stepUp() throws for step="any"; like the native spin buttons, the step is then 1.
    const value = input.valueAsNumber, next = value + (direction === 'up' ? 1 : -1);
    input.valueAsNumber = Math.max(min ?? -Infinity, Math.min(max ?? Infinity, Number(next.toFixed(Math.min(20, places(value))))));
  }
  if (input.value === before) return false;
  const EventType = input.ownerDocument.defaultView?.Event;
  if (EventType) for (const type of ['input', 'change']) input.dispatchEvent(new EventType(type, { bubbles: true }));
  return true;
}
