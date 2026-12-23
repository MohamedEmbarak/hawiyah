import type { Fixture } from './support';

export default {
  vanilla: `<section class="hw-toast-region" tabindex="-1" aria-label="Notices" data-variant="banner" data-position="top-end" data-hw="toast-region"><div role="status" data-hw-live="polite"><article class="hw-toast" data-hw-toast="a" data-tone="success"><span class="hw-toast-icon" aria-hidden="true"></span>
    <div class="hw-toast-content"><strong>Saved</strong><p>The draft was saved.</p></div><button type="button" class="hw-button hw-toast-dismiss" data-variant="ghost" data-size="md" data-hw-dismiss aria-label="Close"><span class="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true"></span></button></article></div><div role="alert" data-hw-live="assertive"></div></section>`,
  react: ({ ToastRegion }, h) => [h(ToastRegion, { label: 'Notices', variant: 'banner', position: 'top-end', getDismissLabel: 'Close', onDismiss: () => {}, messages: [{ id: 'a', title: 'Saved', message: 'The draft was saved.', tone: 'success' }] })],
  vue: ({ ToastRegion }, h) => [h(ToastRegion, { label: 'Notices', variant: 'banner', position: 'top-end', getDismissLabel: 'Close', onDismiss: () => {}, messages: [{ id: 'a', title: 'Saved', message: 'The draft was saved.', tone: 'success' }] })],
  angular: '<hw-toast-region label="Notices" variant="banner" position="top-end" getDismissLabel="Close" (dismissed)="(0)" [messages]="messages" />',
  state: { messages: [{ id: 'a', title: 'Saved', message: 'The draft was saved.', tone: 'success' }] },
} satisfies Fixture;
