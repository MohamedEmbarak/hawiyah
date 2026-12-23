import type { Fixture } from './support';

export default {
  vanilla: `<dialog class="hw-dialog" id="review" data-hw="dialog" aria-labelledby="review-title"><header class="hw-dialog-header"><h2 id="review-title">Review</h2><button class="hw-button" type="button" data-variant="ghost" data-size="md" aria-label="Close" data-hw-dialog-close><span class="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true"></span></button></header>
    <div class="hw-dialog-body">Text</div><footer class="hw-dialog-footer">Actions</footer></dialog>`,
  react: ({ Dialog }, h) => [h(Dialog, { title: 'Review', closeLabel: 'Close', defaultOpen: true, footer: 'Actions', children: 'Text' })],
  vue: ({ Dialog }, h) => [h(Dialog, { title: 'Review', closeLabel: 'Close', defaultOpen: true }, { default: () => 'Text', footer: () => 'Actions' })],
  angular: '<hw-dialog title="Review" closeLabel="Close" open>Text<span hwDialogFooter>Actions</span></hw-dialog>',
} satisfies Fixture;
