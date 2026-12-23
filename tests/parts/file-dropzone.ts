import type { Fixture } from './support';

export default {
  vanilla: '<div class="hw-field hw-file-dropzone" data-hw="file-dropzone" data-state="error"><label class="hw-label" for="files">Documents</label><p class="hw-file-dropzone-instruction">Drop them here.</p><input class="hw-input" id="files" type="file" aria-invalid="true" data-hw-file-input><p class="hw-error">Choose a file.</p></div>\
<div class="hw-field hw-file-dropzone" data-hw="file-dropzone" data-hw-readonly="true"><label class="hw-label" for="sent">Sent</label><p class="hw-file-dropzone-instruction">Drop them here.</p><input class="hw-input" id="sent" type="file" data-hw-file-input></div>',
  react: ({ FileDropzone }, h) => [h(FileDropzone, { label: 'Documents', dropLabel: 'Drop them here.', error: 'Choose a file.' }), h(FileDropzone, { label: 'Sent', dropLabel: 'Drop them here.', readOnly: true })],
  vue: ({ FileDropzone }, h) => [h(FileDropzone, { label: 'Documents', dropLabel: 'Drop them here.', error: 'Choose a file.' }), h(FileDropzone, { label: 'Sent', dropLabel: 'Drop them here.', readonly: true })],
  angular: '<hw-file-dropzone label="Documents" dropLabel="Drop them here." error="Choose a file." /><hw-file-dropzone label="Sent" dropLabel="Drop them here." readOnly />',
} satisfies Fixture;
