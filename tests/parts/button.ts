import type { Fixture } from './support';

export default {
  vanilla: `<button class="hw-button" type="button" data-variant="danger" data-size="lg" aria-pressed="true">Delete</button><button class="hw-button" type="button" data-variant="primary" data-size="md" disabled aria-busy="true">Send</button>
    <button class="hw-button" type="button" data-variant="ghost" data-size="sm" data-icon-only aria-label="Next" aria-disabled="true">+</button>`,
  react: ({ Button }, h) => [h(Button, { variant: 'danger', size: 'lg', 'aria-pressed': true }, 'Delete'), h(Button, { loading: true }, 'Send'), h(Button, { variant: 'ghost', size: 'sm', 'data-icon-only': '', 'aria-label': 'Next', 'aria-disabled': true } as object, '+')],
  vue: ({ Button }, h) => [h(Button, { variant: 'danger', size: 'lg', 'aria-pressed': true }, () => 'Delete'), h(Button, { loading: true }, () => 'Send'), h(Button, { variant: 'ghost', size: 'sm', 'data-icon-only': '', 'aria-label': 'Next', 'aria-disabled': true }, () => '+')],
  angular: '<button hwButton variant="danger" size="lg" aria-pressed="true">Delete</button><button hwButton loading>Send</button><button hwButton variant="ghost" size="sm" data-icon-only aria-label="Next" aria-disabled="true">+</button>',
} satisfies Fixture;
