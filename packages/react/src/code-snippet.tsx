'use client';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { ComponentPropsWithRef, CSSProperties, ReactNode } from 'react';
import { checkSingleLine, codeLines, foldedLines, hasText, observeCodeArea, revealFolded } from '@hawiyah/core/internal';
import type { CodeArea } from '@hawiyah/core/internal';
import { CopyButton } from './copy-button.js';
import { cx, text, useControllable } from './shared.js';

export interface CodeSnippetProps extends Omit<ComponentPropsWithRef<'div'>, 'children' | 'title'> {
  /** Name of the listing for a screen reader. */
  label: string;
  /** What is copied and, without `renderCode`, what is shown. */
  code: string;
  /** A file name or a caption above the code. */
  title?: string;
  /** Name of the copy button. It is needed, like the two messages. */
  copyLabel?: string;
  copiedMessage?: string;
  failedMessage?: string;
  /** `single-line` shows one line of code in the height of a control. */
  variant?: 'multi-line' | 'single-line';
  /** Wraps long lines, so that nothing scrolls. */
  wrap?: boolean;
  /** Numbers the lines. The numbers are neither read nor copied. */
  lineNumbers?: boolean;
  /** Folds a longer block to this many lines once the script runs, and needs `expandLabel` and `collapseLabel` for the button below. */
  visibleLines?: number;
  expandLabel?: string;
  collapseLabel?: string;
  /** Whether a block with `visibleLines` shows all of them. */
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  /** Coloured code of the application, with the classes `hw-code-token-*`. For `lineNumbers` it puts every line with its line break into a `span.hw-code-line`. */
  renderCode?: (code: string) => ReactNode;
}

/** A piece of code with its name and a button that copies it. The listing is a stop for Tab only while it scrolls. */
export function CodeSnippet({ label, code, title, copyLabel, copiedMessage, failedMessage, variant, wrap = false, lineNumbers = false, visibleLines, expandLabel, collapseLabel, expanded: controlled, defaultExpanded = false, onExpandedChange, renderCode, className, ...props }: CodeSnippetProps) {
  const generated = useId(), id = `${props.id ?? generated}-code`;
  const listing = useRef<HTMLPreElement>(null), asked = useRef(false);
  // A server cannot measure, so the listing is a stop for Tab until the browser has.
  const [area, setArea] = useState<{ overflow?: CodeArea['overflow']; tabStop: boolean }>({ tabStop: true });
  const [mounted, setMounted] = useState(false);
  const [expanded, setExpanded] = useControllable(controlled, defaultExpanded, onExpandedChange);
  const singleLine = variant === 'single-line', wraps = wrap && !singleLine;
  if (singleLine) checkSingleLine(code, { title, wrap, lineNumbers, visibleLines });
  const lines = codeLines(code), shown = lines.join('');
  const name = text('CodeSnippet', 'label', label);
  const copyName = text('CodeSnippet', 'copyLabel', copyLabel), copied = text('CodeSnippet', 'copiedMessage', copiedMessage), failed = text('CodeSnippet', 'failedMessage', failedMessage);
  const folds = !singleLine && (visibleLines ?? 0) >= 1;
  const expandText = folds ? text('CodeSnippet', 'expandLabel', expandLabel, 'visibleLines is given') : undefined;
  const collapseText = folds ? text('CodeSnippet', 'collapseLabel', collapseLabel, 'visibleLines is given') : undefined;
  // Without a script, and without a button that shows them again, no line is folded away.
  const folded = mounted && expandText && collapseText ? foldedLines(lines.length, visibleLines) : undefined;
  useLayoutEffect(() => { setMounted(true); }, []);
  useEffect(() => wraps ? undefined : observeCodeArea(listing.current!, setArea), [wraps]);
  useEffect(() => { if (asked.current && !expanded) revealFolded(listing.current!.parentElement!); asked.current = false; });
  const caption = !singleLine && hasText(title) && title, tabStop = area.tabStop && !wraps;
  const copy = copyName && copied && failed && <div className="hw-code-block-actions"><CopyButton text={code} label={copyName} copiedMessage={copied} failedMessage={failed} size="sm" /></div>;
  return <div {...props} className={cx('hw-code-snippet hw-code-block', className)} data-variant={variant} data-wrap={wraps || undefined} data-expanded={folded ? expanded : undefined}>
    {caption && <div className="hw-code-block-header"><span className="hw-code-block-title"><bdi>{caption}</bdi></span>{copy}</div>}
    <pre ref={listing} className="hw-code-block-content" id={id} dir="ltr" translate="no" role={tabStop ? 'group' : undefined} aria-label={tabStop ? name : undefined} tabIndex={tabStop ? 0 : undefined} data-overflow={wraps ? undefined : area.overflow} style={folded ? { '--hw-code-snippet-lines': folded } as CSSProperties : undefined}><code>{renderCode ? renderCode(shown) : lineNumbers && !singleLine ? lines.map((line, index) => <span key={index} className="hw-code-line">{line}</span>) : shown}</code></pre>
    {!caption && copy}
    {folded && <div className="hw-code-block-more"><button type="button" className="hw-button" data-variant="ghost" data-size="sm" aria-expanded={expanded} aria-controls={id} onClick={() => { asked.current = true; setExpanded(held => !held); }}>{expanded ? collapseText : expandText}</button></div>}
  </div>;
}
