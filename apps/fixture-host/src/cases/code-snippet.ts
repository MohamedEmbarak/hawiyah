// code-snippet: the request of a service as a listing with a title, folded with numbered lines, coloured by the page and
// wrapped, and two commands in the single-line form. Folding reports the expanded state in data-log of the section.
import { Component } from '@angular/core';
import { HwCodeSnippetComponent } from '@hawiyah/angular';
import { CodeSnippet } from '@hawiyah/react';
import { createCodeSnippet } from '@hawiyah/vanilla';
import { CodeSnippet as VueCodeSnippet } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';
import { recorder } from '../shared/requests';

const files = ['ground-floor', 'first-floor'].map((plan) => `"https://files.example.org/requests/2026/temporary-event-permit/site-plan-${plan}.pdf"`);
const body = `{
  "service": "temporary-event-permit",
  "attachments": [${files.join(', ')}],
  "event": {
    "from": "2026-10-01",
    "to": "2026-10-03"
  }
}
`;
const coloured = [['keyword', 'const'], ['', ' total = '], ['number', '1150'], ['', ';']] as const;
const curl = 'curl --request POST https://api.example.org/v1/requests --header "Content-Type: application/json" --data @request.json';
const address = 'https://api.example.org/v1/requests?service=temporary-event-permit&city=riyadh&from=2026-10-01&to=2026-10-03&status=approved&sort=newest&page=3&per-page=25&fields=reference,title,applicant,fee,decision,updated';

interface Snippet { look: string; label: string; copyLabel: string; code: string; title?: string; wrap?: boolean; lineNumbers?: boolean; visibleLines?: number; variant?: 'single-line' }
const texts = (t: FixtureContext['t']) => ({
  shared: { copiedMessage: t('Copied', 'تم النسخ'), failedMessage: t('Not copied. Select the code and copy it yourself.', 'لم يُنسخ. حدّد الشفرة ثم انسخها بنفسك.'), expandLabel: t('Show all lines', 'عرض كل الأسطر'), collapseLabel: t('Show fewer lines', 'عرض أسطر أقل') },
  snippets: [
    { look: 'titled', label: t('Request body', 'محتوى الطلب'), copyLabel: t('Copy the request body', 'نسخ محتوى الطلب'), title: 'request.json', code: body },
    { look: 'folded', label: t('Example of a request', 'مثال على طلب'), copyLabel: t('Copy the example', 'نسخ المثال'), code: body, lineNumbers: true, visibleLines: 4 },
    { look: 'coloured', label: t('Fee', 'الرسوم'), copyLabel: t('Copy the fee', 'نسخ الرسوم'), code: coloured.map(([, text]) => text).join('') },
    { look: 'wrapped', label: t('Send the request', 'إرسال الطلب'), copyLabel: t('Copy the command that sends it', 'نسخ أمر الإرسال'), code: curl, wrap: true },
    { look: 'command', label: t('Installation command', 'أمر التثبيت'), copyLabel: t('Copy the installation command', 'نسخ أمر التثبيت'), code: 'npm install @example/requests', variant: 'single-line' },
    { look: 'address', label: t('Address of the list', 'عنوان القائمة'), copyLabel: t('Copy the address', 'نسخ العنوان'), code: address, variant: 'single-line' },
  ] satisfies Snippet[],
});
const roles = (role: string) => role && `hw-code-token-${role}`;

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const { shared, snippets } = texts(t), log = recorder(root), safe = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
    html(root, snippets.map(({ look, label, copyLabel, code, title, wrap, lineNumbers, variant }: Snippet) => {
      const copy = `<div class="hw-code-block-actions"><span class="hw-copy"><button type="button" class="hw-button hw-icon-button" data-variant="ghost" data-size="sm" aria-label="${copyLabel}"><span class="hw-icon" data-icon="copy-01" aria-hidden="true"></span></button><span class="hw-copy-message" role="status" aria-live="polite" aria-atomic="true"></span></span></div>`;
      const content = look === 'coloured' ? coloured.map(([role, text]) => role ? `<span class="${roles(role)}">${text}</span>` : text).join('') : lineNumbers ? code.replace(/.*\n/g, (line) => `<span class="hw-code-line">${safe(line)}</span>`) : safe(code);
      return `<div data-look="${look}"><div class="hw-code-snippet hw-code-block"${variant ? ` data-variant="${variant}"` : ''}${wrap ? ' data-wrap="true"' : ''}>${title ? `<div class="hw-code-block-header"><span class="hw-code-block-title"><bdi>${title}</bdi></span>${copy}</div>` : ''}<pre class="hw-code-block-content" id="listing-${look}" dir="ltr" translate="no"${wrap ? '' : ` role="group" aria-label="${label}" tabindex="0"`}><code>${content}</code></pre>${title ? '' : copy}</div></div>`;
    }).join(''));
    const controllers = snippets.map(({ look, visibleLines }: Snippet) => createCodeSnippet(root.querySelector<HTMLElement>(`[data-look="${look}"] > div`)!, { ...shared, visibleLines, onExpandedChange: log }));
    return () => { controllers.forEach((controller) => controller.destroy()); root.replaceChildren(); };
  },
  react(root, { t }) {
    const { shared, snippets } = texts(t), log = recorder(root);
    return mountReact(root, snippets.map(({ look, ...snippet }) => h('div', { key: look, 'data-look': look }, h(CodeSnippet, { ...shared, ...snippet, onExpandedChange: log, renderCode: look === 'coloured' ? () => coloured.map(([role, text]) => role ? h('span', { key: text, className: roles(role) }, text) : text) : undefined }))));
  },
  vue(root, { t }) {
    const { shared, snippets } = texts(t), log = recorder(root);
    return mountVue(root, { render: () => snippets.map(({ look, ...snippet }) => vh('div', { key: look, 'data-look': look }, [vh(VueCodeSnippet, { ...shared, ...snippet, 'onUpdate:expanded': log }, look === 'coloured' ? { code: () => coloured.map(([role, text]) => role ? vh('span', { class: roles(role) }, text) : text) } : {})])) });
  },
  angular(root, { t }) {
    const text = texts(t), report = recorder(root);
    @Component({
      selector: 'fixture-code-snippet',
      standalone: true,
      imports: [HwCodeSnippetComponent],
      template: `<ng-template #colours>@for (part of coloured; track $index) {@if (part[0]) {<span [class]="roles(part[0])">{{ part[1] }}</span>} @else {{{ part[1] }}}}</ng-template>@for (snippet of snippets; track snippet.look) {<div [attr.data-look]="snippet.look"><hw-code-snippet [label]="snippet.label" [code]="snippet.code" [title]="snippet.title ?? ''" [variant]="snippet.variant" [wrap]="snippet.wrap" [lineNumbers]="snippet.lineNumbers" [visibleLines]="snippet.visibleLines" [copyLabel]="snippet.copyLabel" [copiedMessage]="shared.copiedMessage" [failedMessage]="shared.failedMessage" [expandLabel]="shared.expandLabel" [collapseLabel]="shared.collapseLabel" [codeTemplate]="snippet.look === 'coloured' ? colours : undefined" (expandedChange)="report($event)" /></div>}`,
    })
    class FixtureCodeSnippet {
      shared = text.shared; snippets: Snippet[] = text.snippets; coloured = coloured; roles = roles; report = report;
    }
    return mountAngular(root, FixtureCodeSnippet);
  },
};

export default fixture;
