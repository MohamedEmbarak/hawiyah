import type { Fixture } from './support';

export default {
  vanilla: `<span class="hw-copy" data-hw="copy-button" data-hw-text="A-1" data-hw-copied-message="Copied" data-hw-failed-message="Not copied"><button type="button" class="hw-button hw-icon-button" data-variant="ghost" data-size="md" aria-label="Copy"><span class="hw-icon" data-icon="copy-01" aria-hidden="true"></span></button><span class="hw-copy-message" role="status"></span></span>`,
  react: ({ CopyButton }, h) => [h(CopyButton, { text: 'A-1', label: 'Copy', copiedMessage: 'Copied', failedMessage: 'Not copied' })],
  vue: ({ CopyButton }, h) => [h(CopyButton, { text: 'A-1', label: 'Copy', copiedMessage: 'Copied', failedMessage: 'Not copied' })],
  angular: '<hw-copy-button text="A-1" label="Copy" copiedMessage="Copied" failedMessage="Not copied" />',
} satisfies Fixture;
