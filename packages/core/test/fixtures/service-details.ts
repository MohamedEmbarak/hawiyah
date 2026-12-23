// ServiceDetails: the same content for the tests of every adapter, and the HTML that each of them renders for it.
export const service = {
  title: 'Building permit', description: 'Ask for a permit and follow it.',
  metadata: [{ term: 'Duration', description: '5 days' }, { term: 'Fee', description: '300 riyals' }],
  requirements: ['A deed', 'A plan'], requirementsLabel: 'Requirements',
};
export const more = {
  metadataLabel: 'Service details', stepsLabel: 'Steps', documentsLabel: 'Required documents',
  steps: ['Fill in the form', { id: 'pay', title: 'Pay the fee', content: 'Within three days.' }, { content: 'Wait for the answer' }],
  documents: [{ id: 'form', label: 'Application form', href: '/form.pdf', meta: 'PDF, 240 KB', description: 'Signed by the owner.' }, { label: 'Copy of the deed', description: 'Both sides.' }, { label: 'Plan', href: '/plan.pdf' }],
};
const header = (level = 2) => `<header><h${level}>Building permit</h${level}><p>Ask for a permit and follow it.</p></header>`;
const facts = '<dl class="hw-description-list"><div><dt>Duration</dt><dd>5 days</dd></div><div><dt>Fee</dt><dd>300 riyals</dd></div></dl>';
const requirements = '<section><h3>Requirements</h3><ul><li>A deed</li><li>A plan</li></ul></section>';
const icon = (name: string) => `<span class="hw-icon" data-icon="${name}" aria-hidden="true"></span>`;
/** The markup without the parts of the card, with `<p>More</p>` as further content and a button as the action. */
export const todayHtml = `<article class="hw-service-details">${header()}${facts}${requirements}<p>More</p><footer><button type="button">Start</button></footer></article>`;
/** The markup with every part: `<p>Call 19900</p>` as contact and `<a href="/faq">Questions</a>` as faq. */
export const columnsHtml = `<article class="hw-service-details" data-layout="columns">${header()}
<div class="hw-service-layout">
<div class="hw-service-main">
<section><h3>Steps</h3><ol class="hw-service-steps" role="list"><li>Fill in the form</li><li><div class="hw-service-step-title">Pay the fee</div><div>Within three days.</div></li><li><div>Wait for the answer</div></li></ol></section>
${requirements}
<section><h3>Required documents</h3><ul class="hw-service-documents" role="list"><li><a class="hw-link" href="/form.pdf" aria-describedby="form">${icon('download-01')}Application form</a> <bdi class="hw-service-document-meta" id="form">PDF, 240 KB</bdi><div class="hw-service-document-description">Signed by the owner.</div></li><li>${icon('file-01')}Copy of the deed<div class="hw-service-document-description">Both sides.</div></li><li><a class="hw-link" href="/plan.pdf">${icon('download-01')}Plan</a></li></ul></section>
<p>More</p>
</div>
<aside class="hw-service-aside" aria-labelledby="facts"><h3 id="facts">Service details</h3>${facts}<p>Call 19900</p><a href="/faq">Questions</a><button type="button">Start</button></aside>
</div></article>`;
