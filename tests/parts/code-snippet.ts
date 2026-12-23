import type { Fixture } from './support';

const code = 'one\ntwo\nthree\n', texts = { label: 'Listing', copyLabel: 'Copy', copiedMessage: 'Copied', failedMessage: 'Not copied' }, folds = { visibleLines: 2, expandLabel: 'Show all', collapseLabel: 'Show less' };
const attributes = 'data-hw="code-snippet" data-hw-label="Listing" data-hw-copy-label="Copy" data-hw-copied-message="Copied" data-hw-failed-message="Not copied"';
const actions = '<div class="hw-code-block-actions"><span class="hw-copy"><button type="button" class="hw-button hw-icon-button" data-variant="ghost" data-size="sm" aria-label="Copy"><span class="hw-icon" data-icon="copy-01" aria-hidden="true"></span></button><span class="hw-copy-message" role="status"></span></span></div>';
const lines = code.split(/(?<=\n)/).map(line => `<span class="hw-code-line">${line}</span>`).join('');

export default {
  vanilla: `<div class="hw-code-snippet hw-code-block" data-variant="multi-line" ${attributes} data-hw-visible-lines="2" data-hw-expand-label="Show all" data-hw-collapse-label="Show less"><div class="hw-code-block-header"><span class="hw-code-block-title"><bdi>list.txt</bdi></span>${actions}</div><pre class="hw-code-block-content"><code>${lines}</code></pre></div>`
    + `<div class="hw-code-snippet hw-code-block" data-wrap="true" ${attributes}><pre class="hw-code-block-content"><code>${code}</code></pre>${actions}</div>`,
  react: ({ CodeSnippet }, h) => [h(CodeSnippet, { key: 1, ...texts, ...folds, code, title: 'list.txt', variant: 'multi-line', lineNumbers: true }), h(CodeSnippet, { key: 2, ...texts, code, wrap: true })],
  vue: ({ CodeSnippet }, h) => [h(CodeSnippet, { ...texts, ...folds, code, title: 'list.txt', variant: 'multi-line', lineNumbers: true }), h(CodeSnippet, { ...texts, code, wrap: true })],
  angular: `<hw-code-snippet label="Listing" copyLabel="Copy" copiedMessage="Copied" failedMessage="Not copied" title="list.txt" variant="multi-line" lineNumbers [visibleLines]="2" expandLabel="Show all" collapseLabel="Show less" [code]="code" /><hw-code-snippet label="Listing" copyLabel="Copy" copiedMessage="Copied" failedMessage="Not copied" wrap [code]="code" />`,
  state: { code },
} satisfies Fixture;
