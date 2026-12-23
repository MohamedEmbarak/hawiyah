import { Accordion, Button, Carousel, Combobox, DatePicker, Dialog, Grid, Menu, RatingDisplay, StepProgress, TreeView } from '@hawiyah/vue';
import { createApp, createSSRApp, h } from 'vue';
import { appointment, carousel, cells, city, day, dialog, dialogText, files, menu, menuTrigger, progress, questions, rating, slides } from './content';

const cards = () => cells.map((cell) => h('p', cell));
export const page = {
  render: () => [
    h(Grid, { columns: 3 }, cards),
    h(Grid, { class: 'request-cards' }, cards),
    h(RatingDisplay, rating),
    h(StepProgress, progress),
    h(Carousel, { ...carousel, defaultIndex: 1, slides }),
    h(TreeView, { ...files, defaultExpanded: ['documents'] }),
    h(Accordion, { items: questions }),
    h(Dialog, dialog, { trigger: ({ attrs }: { attrs: Record<string, unknown> }) => h(Button, attrs, () => dialog.title), default: () => dialogText }),
    h(Menu, { ...menu, triggerLabel: menuTrigger }),
    h(Combobox, city),
    h(DatePicker, { ...appointment, defaultValue: day }),
  ],
};

if (typeof document !== 'undefined') {
  const root = document.querySelector('main')!;
  (root.hasChildNodes() ? createSSRApp(page) : createApp(page)).mount(root);
}
