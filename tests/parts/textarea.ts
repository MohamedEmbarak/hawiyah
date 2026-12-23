import type { Fixture } from './support';

export default {
  vanilla: '<div class="hw-field"><label class="hw-label" for="note">Note</label><textarea class="hw-textarea" id="note" data-size="lg" data-variant="filled" aria-invalid="true"></textarea><p class="hw-error">Enter a note.</p></div>',
  react: ({ Textarea }, h) => [h(Textarea, { label: 'Note', size: 'lg', variant: 'filled', error: 'Enter a note.' })],
  vue: ({ Textarea }, h) => [h(Textarea, { label: 'Note', size: 'lg', variant: 'filled', error: 'Enter a note.' })],
  angular: '<hw-textarea label="Note" size="lg" variant="filled" error="Enter a note." />',
} satisfies Fixture;
