// CodeMirror 6, set up for the guide: light DGA colours, line numbers, history,
// bracket matching, and one language at a time. Code always reads left to right.
// Tab is left to the browser, so keyboard users can leave the editor with Tab.
// A compile error marks its line until the next edit.
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { css } from '@codemirror/lang-css';
import { html } from '@codemirror/lang-html';
import { javascript } from '@codemirror/lang-javascript';
import { vue } from '@codemirror/lang-vue';
import { bracketMatching, HighlightStyle, indentOnInput, syntaxHighlighting } from '@codemirror/language';
import { Compartment, EditorState, RangeSet, StateEffect, StateField, type Extension } from '@codemirror/state';
import {
  Decoration, drawSelection, EditorView, GutterMarker, gutterLineClass, highlightActiveLine, highlightActiveLineGutter, keymap, lineNumbers,
} from '@codemirror/view';
import { tags } from '@lezer/highlight';
import type { SetupFile } from './setup';

const highlight = HighlightStyle.define([
  { tag: [tags.keyword, tags.modifier, tags.controlKeyword, tags.operatorKeyword], color: '#93370C' },
  { tag: [tags.tagName, tags.typeName, tags.className], color: '#1849A9' },
  { tag: [tags.string, tags.special(tags.string), tags.regexp], color: '#085D3A' },
  { tag: [tags.attributeName, tags.propertyName], color: '#6F1877' },
  { tag: [tags.number, tags.bool, tags.null, tags.atom], color: '#B42318' },
  { tag: [tags.comment, tags.lineComment, tags.blockComment], color: '#6C737F', fontStyle: 'italic' },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName)], color: '#0E4F31' },
  { tag: [tags.angleBracket, tags.bracket, tags.punctuation, tags.separator], color: '#4D5761' },
  { tag: tags.definition(tags.variableName), color: 'var(--hw-color-text)' },
]);

const theme = EditorView.theme({
  '&': {
    height: '100%',
    fontSize: '0.875rem',
    backgroundColor: 'var(--code-ground)',
    color: 'var(--hw-color-text)',
  },
  '.cm-scroller': {
    fontFamily: 'var(--hw-font-mono), ui-monospace, monospace',
    lineHeight: '1.75',
  },
  '.cm-content': { padding: '0.75rem 0', caretColor: 'var(--hw-color-primary)' },
  '.cm-line': { padding: '0 1rem 0 0.75rem' },
  '.cm-gutters': {
    backgroundColor: 'var(--code-ground)',
    color: 'var(--hw-color-text-subtle)',
    border: 'none',
    paddingInlineStart: '0.5rem',
  },
  '.cm-activeLine': { backgroundColor: 'color-mix(in srgb, var(--hw-color-primary) 5%, transparent)' },
  '.cm-activeLineGutter': { backgroundColor: 'transparent', color: 'var(--hw-color-text-muted)' },
  // The editor is a tab stop: keyboard focus shows on the whole pane.
  '&.cm-focused': { outline: 'var(--hw-focus-width, 2px) solid var(--hw-color-focus)', outlineOffset: '-2px' },
  '.cm-cursor, .cm-dropCursor': { borderLeftColor: 'var(--hw-color-primary)', borderLeftWidth: '2px' },
  '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, ::selection': {
    backgroundColor: 'color-mix(in srgb, var(--hw-color-primary) 18%, transparent) !important',
  },
  '.cm-error-line': { backgroundColor: 'color-mix(in srgb, var(--hw-color-danger) 9%, transparent)' },
  '.cm-gutterElement.cm-error-gutter': { color: 'var(--hw-color-danger)', fontWeight: '700' },
  '.cm-matchingBracket': { backgroundColor: 'color-mix(in srgb, var(--hw-color-primary) 16%, transparent)', outline: '1px solid color-mix(in srgb, var(--hw-color-primary) 40%, transparent)' },
});

/** The line of the last compile error (1-based), or 0. Any edit clears it. */
const setError = StateEffect.define<number>();

class ErrorGutter extends GutterMarker {
  elementClass = 'cm-error-gutter';
}
const errorGutter = new ErrorGutter();

const errorLine = StateField.define<number>({
  create: () => 0,
  update(line, transaction) {
    for (const effect of transaction.effects) if (effect.is(setError)) return effect.value;
    return transaction.docChanged ? 0 : line;
  },
  provide: (field) => [
    EditorView.decorations.from(field, (line) => (view) => {
      if (line < 1 || line > view.state.doc.lines) return Decoration.none;
      const from = view.state.doc.line(line).from;
      return Decoration.set([Decoration.line({ class: 'cm-error-line' }).range(from)]);
    }),
    gutterLineClass.compute([field], (state) => {
      const line = state.field(field);
      if (line < 1 || line > state.doc.lines) return RangeSet.empty;
      return RangeSet.of([errorGutter.range(state.doc.line(line).from)]);
    }),
  ],
});

function languageOf(kind: SetupFile['language']): Extension {
  switch (kind) {
    case 'html': return html();
    case 'vue': return vue();
    case 'tsx': return javascript({ jsx: true, typescript: true });
    case 'jsx': return javascript({ jsx: true });
    case 'ts': return javascript({ typescript: true });
    case 'css': return css();
    default: return javascript();
  }
}

export interface CodeEditor {
  /** Replaces the document; never reported as an edit. */
  show(source: string, language: SetupFile['language'], readOnly: boolean, label: string): void;
  value(): string;
  focused(): boolean;
  focus(): void;
  /** Marks the line of a compile error (0 clears the mark). */
  markError(line: number): void;
  /** Puts the cursor at the start of a line, scrolls the editor to it and focuses it. */
  goToLine(line: number): void;
  readonly view: EditorView;
}

export function createCodeEditor(parent: HTMLElement, onEdit: (source: string) => void): CodeEditor {
  const language = new Compartment();
  const readOnly = new Compartment();
  const label = new Compartment();
  let silent = false;
  const view = new EditorView({
    parent,
    state: EditorState.create({
      doc: '',
      extensions: [
        lineNumbers(),
        highlightActiveLineGutter(),
        history(),
        drawSelection(),
        indentOnInput(),
        bracketMatching(),
        highlightActiveLine(),
        syntaxHighlighting(highlight),
        errorLine,
        keymap.of([...defaultKeymap, ...historyKeymap]),
        theme,
        language.of(javascript()),
        readOnly.of(EditorState.readOnly.of(false)),
        label.of(EditorView.contentAttributes.of({ 'aria-label': '' })),
        EditorView.contentAttributes.of({ dir: 'ltr', lang: 'en', spellcheck: 'false', autocapitalize: 'off' }),
        EditorView.editorAttributes.of({ dir: 'ltr' }),
        EditorView.updateListener.of((update) => {
          if (update.docChanged && !silent) onEdit(update.state.doc.toString());
        }),
      ],
    }),
  });

  return {
    view,
    show(source, kind, isReadOnly, name) {
      silent = true;
      view.dispatch({
        changes: { from: 0, to: view.state.doc.length, insert: source },
        effects: [
          language.reconfigure(languageOf(kind)),
          readOnly.reconfigure(EditorState.readOnly.of(isReadOnly)),
          label.reconfigure(EditorView.contentAttributes.of({ 'aria-label': name })),
        ],
        selection: { anchor: 0 },
      });
      silent = false;
      // Scroll the editor itself to the top: scrollIntoView would also scroll the page.
      view.scrollDOM.scrollTop = 0;
      view.scrollDOM.scrollLeft = 0;
    },
    value: () => view.state.doc.toString(),
    focused: () => view.hasFocus,
    focus: () => view.focus(),
    markError(line) {
      view.dispatch({ effects: setError.of(line) });
    },
    goToLine(line) {
      if (line < 1 || line > view.state.doc.lines) return;
      const from = view.state.doc.line(line).from;
      view.dispatch({ selection: { anchor: from }, effects: EditorView.scrollIntoView(from, { y: 'center' }) });
      view.focus();
    },
  };
}
