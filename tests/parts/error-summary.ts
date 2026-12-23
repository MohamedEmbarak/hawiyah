import type { Fixture } from './support';

export default {
  vanilla: '<div class="hw-error-summary" role="group" tabindex="-1" aria-labelledby="problems" data-hw="error-summary" data-hw-auto-focus="false"><h2 class="hw-error-summary-title" id="problems">Two answers are missing</h2><ul class="hw-error-summary-list"><li><a class="hw-link" href="#name">Enter your name.</a></li></ul></div>',
  react: ({ ErrorSummary }, h) => [h(ErrorSummary, { title: 'Two answers are missing', autoFocus: false, items: [{ fieldId: 'name', message: 'Enter your name.' }] })],
  vue: ({ ErrorSummary }, h) => [h(ErrorSummary, { title: 'Two answers are missing', autoFocus: false, items: [{ fieldId: 'name', message: 'Enter your name.' }] })],
  angular: `<hw-error-summary title="Two answers are missing" [autoFocus]="false" [items]="[{fieldId: 'name', message: 'Enter your name.'}]" />`,
} satisfies Fixture;
