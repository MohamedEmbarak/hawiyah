import type { Fixture } from './support';

export default {
  vanilla: '<div class="hw-field hw-upload"><label class="hw-label" for="file">Document</label><input class="hw-input" id="file" type="file" aria-invalid="true"><p class="hw-error">Choose a file.</p></div>',
  react: ({ FileUpload }, h) => [h(FileUpload, { label: 'Document', error: 'Choose a file.' })],
  vue: ({ FileUpload }, h) => [h(FileUpload, { label: 'Document', error: 'Choose a file.' })],
  angular: '<hw-file-upload label="Document" error="Choose a file." />',
} satisfies Fixture;
