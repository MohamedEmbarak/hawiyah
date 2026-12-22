/** Rewrites the text a reader typed with `normalize` and keeps the selection on the same characters.
 * `normalize` works character by character, as normalizeDigits does: it may replace or drop one, so the part
 * before the caret keeps its own length. Returns the text the input holds afterwards. */
export function rewriteInputText(input: HTMLInputElement, normalize: (text: string) => string): string {
  const text = input.value;
  const next = normalize(text);
  if (next === text) return next;
  // A form fills an input that has no focus too, and Safari moves the focus to an input whose selection is set.
  const { selectionStart: start, selectionEnd: end, selectionDirection: direction } = input;
  const focused = (input.getRootNode() as Document | ShadowRoot).activeElement === input;
  input.value = next;
  if (focused && start !== null && end !== null) {
    input.setSelectionRange(normalize(text.slice(0, start)).length, normalize(text.slice(0, end)).length, direction ?? undefined);
  }
  return next;
}
