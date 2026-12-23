import type { Fixture } from './support';

const files = [{ id: 'a', name: 'a.pdf', size: '2 MB', status: 'uploading' as const, progress: 40, removable: false }, { id: 'b', name: 'b.pdf', href: '/b', status: 'error' as const, message: 'Too large' }];
const texts = { label: 'Files', selectedLabel: 'Selected', uploadingLabel: 'Uploading', completeLabel: 'Complete', errorLabel: 'Failed', getProgressLabel: '{name}', removeLabel: 'Remove', getRemoveLabel: 'Remove {name}', retryLabel: 'Again', getRetryLabel: 'Again {name}' };

export default {
  vanilla: `<div class="hw-file-upload-list"><ul class="hw-upload-list" role="list" tabindex="-1" aria-label="Files"><li class="hw-upload-item" data-status="uploading"><span class="hw-upload-name"><bdi>a.pdf</bdi></span><span class="hw-file-size">2 MB</span><span class="hw-upload-status">Uploading</span><progress max="100" value="40" aria-label="a.pdf"></progress></li>
    <li class="hw-upload-item" data-status="error" data-message="true"><span class="hw-upload-name"><a class="hw-link" href="/b"><bdi>b.pdf</bdi></a></span><span class="hw-upload-status">Too large</span><button type="button" class="hw-button hw-upload-retry" data-variant="ghost" data-size="sm" data-hw-retry>Again</button><button type="button" class="hw-button hw-upload-remove" data-variant="ghost" data-size="sm" data-hw-remove>Remove</button></li></ul><div class="hw-sr-only" role="status"></div></div>`,
  react: ({ FileUploadList }, h) => [h(FileUploadList, { ...texts, files, onRemove: () => {}, onRetry: () => {} })],
  vue: ({ FileUploadList }, h) => [h(FileUploadList, { ...texts, files, onRemove: () => {}, onRetry: () => {} })],
  angular: `<hw-file-upload-list label="Files" selectedLabel="Selected" uploadingLabel="Uploading" completeLabel="Complete" errorLabel="Failed" getProgressLabel="{name}" removeLabel="Remove" getRemoveLabel="Remove {name}" retryLabel="Again" getRetryLabel="Again {name}" [files]="files" (removed)="(0)" (retried)="(0)" />`,
  state: { files },
} satisfies Fixture;
