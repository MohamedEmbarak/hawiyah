import type { Fixture } from './support';

export default {
  vanilla: `<dialog class="hw-dialog hw-drawer" id="review" data-hw="drawer" data-side="bottom" aria-labelledby="review-title"><header class="hw-dialog-header"><h2 id="review-title">Review</h2><button class="hw-button" type="button" data-variant="ghost" data-size="md" aria-label="Close" data-hw-dialog-close><span class="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true"></span></button></header>
    <div class="hw-dialog-body">Text</div><footer class="hw-dialog-footer">Actions</footer></dialog>`,
  react: ({ Drawer }, h) => [h(Drawer, { title: 'Review', closeLabel: 'Close', defaultOpen: true, footer: 'Actions', side: 'bottom', children: 'Text' })],
  vue: ({ Drawer }, h) => [h(Drawer, { title: 'Review', closeLabel: 'Close', defaultOpen: true, side: 'bottom' }, { default: () => 'Text', footer: () => 'Actions' })],
  angular: '<hw-drawer title="Review" closeLabel="Close" open side="bottom">Text<span hwDialogFooter>Actions</span></hw-drawer>',
} satisfies Fixture;
