import { Accordion, Button, Carousel, Combobox, DatePicker, Dialog, Grid, Menu, RatingDisplay, StepProgress, TreeView, type ButtonActionProps } from '@hawiyah/react';
import { createElement as h, Fragment } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { appointment, carousel, cells, city, day, dialog, dialogText, files, menu, menuTrigger, progress, questions, rating, slides } from './content';

const cards = cells.map((cell) => h('p', { key: cell }, cell));
export const page = h(
  Fragment,
  null,
  h(Grid, { columns: 3 }, cards),
  h(Grid, { className: 'request-cards' }, cards),
  h(RatingDisplay, rating),
  h(StepProgress, progress),
  h(Carousel, { ...carousel, defaultIndex: 1, slides: slides.map(({ content }) => content) }),
  h(TreeView, { ...files, defaultExpanded: ['documents'] }),
  h(Accordion, { items: questions }),
  h(Dialog, { ...dialog, trigger: h<ButtonActionProps>(Button, null, dialog.title) }, dialogText),
  h(Menu, { ...menu, trigger: h<ButtonActionProps>(Button, null, menuTrigger) }),
  h(Combobox, city),
  h(DatePicker, { ...appointment, defaultValue: day }),
);

if (typeof document !== 'undefined') {
  const root = document.querySelector('main')!;
  if (root.hasChildNodes()) hydrateRoot(root, page);
  else createRoot(root).render(page);
}
