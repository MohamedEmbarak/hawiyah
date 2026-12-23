import { defineComponent, h, mergeProps, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue';
import type { PropType } from 'vue';
import { checkSingleLine, codeLines, foldedLines, hasText, observeCodeArea, revealFolded } from '@hawiyah/core/internal';
import type { CodeArea } from '@hawiyah/core/internal';
import { CopyButton } from './copy-button.js';
import { needText, useValue } from './shared.js';

/** A piece of code with its name and a button that copies it. The listing is a stop for Tab only while it scrolls. The slot
 * `code` takes coloured code of the application, with the classes `hw-code-token-*`; for `lineNumbers` it puts every line
 * with its line break into a `span.hw-code-line`. */
export const CodeSnippet = defineComponent({
  name: 'HwCodeSnippet', inheritAttrs: false,
  props: {
    /** Name of the listing for a screen reader. */
    label: { type: String, required: true },
    /** What is copied and, without the slot, what is shown. */
    code: { type: String, required: true },
    /** A file name or a caption above the code. */
    title: String,
    /** Name of the copy button. It is needed, like the two messages. */
    copyLabel: String, copiedMessage: String, failedMessage: String,
    /** `single-line` shows one line of code in the height of a control. */
    variant: String as PropType<'multi-line' | 'single-line'>,
    /** Wraps long lines, so that nothing scrolls. */
    wrap: Boolean,
    /** Numbers the lines. The numbers are neither read nor copied. */
    lineNumbers: Boolean,
    /** Folds a longer block to this many lines once the script runs, and needs `expandLabel` and `collapseLabel` for the button below. */
    visibleLines: Number,
    expandLabel: String, collapseLabel: String,
    /** Whether a block with `visibleLines` shows all of them. */
    expanded: { type: Boolean, default: undefined },
    defaultExpanded: Boolean,
  },
  emits: { 'update:expanded': (_expanded: boolean) => true },
  setup(props, { attrs, slots, emit }) {
    const generated = `hw-${useId()}`;
    const listing = ref<HTMLPreElement>();
    // A server cannot measure, so the listing is a stop for Tab until the browser has.
    const area = ref<{ overflow?: CodeArea['overflow']; tabStop: boolean }>({ tabStop: true });
    const mounted = ref(false);
    const model = useValue(() => props.expanded, props.defaultExpanded, value => emit('update:expanded', value));
    const wraps = () => props.wrap && props.variant !== 'single-line';
    let stop: (() => void) | undefined;
    const observe = () => { stop?.(); stop = wraps() ? undefined : observeCodeArea(listing.value!, state => { area.value = state; }); };
    onMounted(() => { mounted.value = true; observe(); });
    watch(wraps, () => { if (mounted.value) observe(); }, { flush: 'post' });
    onBeforeUnmount(() => stop?.());
    const toggle = () => {
      model.set(!model.asked());
      void nextTick(() => { if (!model.value.value) revealFolded(listing.value!.parentElement!); });
    };
    return () => {
      const { code, variant, visibleLines } = props, id = `${attrs.id ?? generated}-code`, singleLine = variant === 'single-line';
      if (singleLine) checkSingleLine(code, { title: props.title, wrap: props.wrap, lineNumbers: props.lineNumbers, visibleLines });
      const lines = codeLines(code), shown = lines.join('');
      const name = needText('CodeSnippet', 'label', props.label);
      const label = needText('CodeSnippet', 'copyLabel', props.copyLabel), copiedMessage = needText('CodeSnippet', 'copiedMessage', props.copiedMessage), failedMessage = needText('CodeSnippet', 'failedMessage', props.failedMessage);
      const folds = !singleLine && (visibleLines ?? 0) >= 1;
      const expandText = folds && needText('CodeSnippet', 'expandLabel', props.expandLabel, 'visibleLines is given');
      const collapseText = folds && needText('CodeSnippet', 'collapseLabel', props.collapseLabel, 'visibleLines is given');
      // Without a script, and without a button that shows them again, no line is folded away.
      const folded = mounted.value && expandText && collapseText ? foldedLines(lines.length, visibleLines) : undefined;
      const expanded = model.value.value, tabStop = area.value.tabStop && !wraps(), titled = !singleLine && hasText(props.title);
      const copy = label && copiedMessage && failedMessage ? h('div', { class: 'hw-code-block-actions' }, h(CopyButton, { text: code, label, copiedMessage, failedMessage, size: 'sm' })) : undefined;
      return h('div', mergeProps(attrs, { class: 'hw-code-snippet hw-code-block', 'data-variant': variant, 'data-wrap': wraps() || undefined, 'data-expanded': folded ? expanded : undefined }), [
        titled ? h('div', { class: 'hw-code-block-header' }, [h('span', { class: 'hw-code-block-title' }, h('bdi', {}, props.title)), copy]) : undefined,
        h('pre', { ref: listing, class: 'hw-code-block-content', id, dir: 'ltr', translate: 'no', role: tabStop ? 'group' : undefined, 'aria-label': tabStop ? name : undefined, tabindex: tabStop ? 0 : undefined, 'data-overflow': wraps() ? undefined : area.value.overflow, ...(folded ? { style: { '--hw-code-snippet-lines': folded } } : {}) },
          h('code', {}, slots.code?.({ code: shown }) ?? (props.lineNumbers && !singleLine ? lines.map((line, index) => h('span', { key: index, class: 'hw-code-line' }, line)) : shown))),
        titled ? undefined : copy,
        folded ? h('div', { class: 'hw-code-block-more' }, h('button', { type: 'button', class: 'hw-button', 'data-variant': 'ghost', 'data-size': 'sm', 'aria-expanded': expanded, 'aria-controls': id, onClick: toggle }, (expanded ? collapseText : expandText) || undefined)) : undefined,
      ]);
    };
  },
});
