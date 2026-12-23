// What the adapters share about an answer of Feedback and RatingFeedback. The states of sending it are in their sending files.
import { sameValue } from './form-reset.js';
import type { Option } from './options.js';

/** The chosen reasons that the next answer offers too, in the order of its list. The others go with the answer they belong to. */
export function keepReasons(offered: readonly Option[] | undefined, chosen: readonly string[] | undefined): string[] {
  return (offered ?? []).map(option => option.value).filter(value => chosen?.includes(value));
}

/** Whether two answers say the same. An answer without reasons is one with an empty list of them. */
export function sameAnswer<Answer extends object>(a: Answer, b: Answer): boolean {
  const names = Object.keys({ ...a, ...b }) as (keyof Answer)[];
  return names.every(name => sameValue(a[name] ?? [], b[name] ?? []));
}
