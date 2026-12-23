import type { Fixture } from './support';

const texts = { title: 'Copy', description: 'Ask for it.', requirementsLabel: 'You need', stepsLabel: 'Steps', documentsLabel: 'Papers', metadataLabel: 'Facts' };
const lists = {
  metadata: [{ term: 'Fee', description: 'None' }], requirements: ['An ID'], steps: ['Ask', { title: 'Wait', content: 'Two days.' }],
  documents: [{ id: 'form', label: 'Form', href: '/form.pdf', meta: 'PDF', description: 'Signed.' }, { label: 'Deed' }],
};
export default {
  vanilla: `<article class="hw-service-details" data-layout="columns"><header><h2>Copy</h2><p>Ask for it.</p></header><div class="hw-service-layout"><div class="hw-service-main"><section><h3>Steps</h3><ol class="hw-service-steps" role="list"><li>Ask</li><li><div class="hw-service-step-title">Wait</div><div>Two days.</div></li></ol></section><section><h3>You need</h3><ul><li>An ID</li></ul></section><section><h3>Papers</h3><ul class="hw-service-documents" role="list"><li><a class="hw-link" href="/form.pdf" aria-describedby="form"><span class="hw-icon" data-icon="download-01" aria-hidden="true"></span>Form</a> <bdi class="hw-service-document-meta" id="form">PDF</bdi><div class="hw-service-document-description">Signed.</div></li><li><span class="hw-icon" data-icon="file-01" aria-hidden="true"></span>Deed</li></ul></section></div><aside class="hw-service-aside" aria-labelledby="facts"><h3 id="facts">Facts</h3><dl class="hw-description-list"><div><dt>Fee</dt><dd>None</dd></div></dl>Start</aside></div></article>`,
  react: ({ ServiceDetails }, h) => [h(ServiceDetails, { ...texts, ...lists, action: 'Start' })],
  vue: ({ ServiceDetails }, h) => [h(ServiceDetails, { ...texts, ...lists }, { action: () => 'Start' })],
  angular: `<hw-service-details title="Copy" description="Ask for it." requirementsLabel="You need" stepsLabel="Steps" documentsLabel="Papers" metadataLabel="Facts" [requirements]="requirements" [metadata]="metadata" [steps]="steps" [documents]="documents"><span hwServiceAction>Start</span></hw-service-details>`,
  state: lists,
} satisfies Fixture;
