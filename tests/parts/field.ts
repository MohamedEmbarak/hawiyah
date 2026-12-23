import type { Fixture } from './support';

export default {
  vanilla: '<div class="hw-field"><label class="hw-label" for="title">Title<span class="hw-required-marker" aria-hidden="true"> *</span></label><input class="hw-input" id="title" aria-invalid="true"><p class="hw-hint">Short</p><p class="hw-error">Enter a title.</p></div>',
  react: ({ Field }, h) => [h(Field, { label: 'Title', hint: 'Short', error: 'Enter a title.', required: true, controlId: 'title', children: h('input', { className: 'hw-input', id: 'title', 'aria-invalid': true }) })],
  vue: ({ Field }, h) => [h(Field, { label: 'Title', hint: 'Short', error: 'Enter a title.', required: true, controlId: 'title' }, () => h('input', { class: 'hw-input', id: 'title', 'aria-invalid': 'true' }))],
  angular: '<hw-field label="Title" hint="Short" error="Enter a title." required controlId="title"><input class="hw-input" id="title" aria-invalid="true"></hw-field>',
} satisfies Fixture;
