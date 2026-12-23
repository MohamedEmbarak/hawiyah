// The components are created by calls, so that no template of the page needs a compiler: the spec links the packages ahead
// of time, as a build of Angular does, and the policy forbids the code that a compiler in the browser would run.
import { createComponent, DOCUMENT, provideZonelessChangeDetection, type ApplicationRef, type Type } from '@angular/core';
import { createApplication } from '@angular/platform-browser';
import { HwAccordionComponent, HwCarouselComponent, HwComboboxComponent, HwDatePickerComponent, HwDialogComponent, HwGridComponent, HwMenuComponent, HwRatingDisplayComponent, HwStepProgressComponent, HwTreeViewComponent } from '@hawiyah/angular';
import { appointment, carousel, cells, city, day, dialog, dialogText, files, menu, menuTrigger, progress, questions, rating, slides } from './content';

/** Renders the page into `main`: in the browser and, from the spec, on the server. */
export function render(app: ApplicationRef): void {
  const document = app.injector.get(DOCUMENT), main = document.querySelector('main')!;
  const element = (name: string, text: string) => Object.assign(document.createElement(name), { textContent: text });
  const add = <Component>(type: Type<Component>, inputs: object, content: Node[] = []) => {
    const component = createComponent(type, { environmentInjector: app.injector, projectableNodes: [content] });
    for (const [name, value] of Object.entries(inputs)) component.setInput(name, value);
    // The document of the server has no append().
    main.appendChild(component.location.nativeElement as Node);
    app.attachView(component.hostView);
    return component;
  };
  const cards = () => cells.map((cell) => element('p', cell));
  add(HwGridComponent, { columns: 3 }, cards());
  (add(HwGridComponent, {}, cards()).location.nativeElement as Element).classList.add('request-cards');
  add(HwRatingDisplayComponent, rating);
  add(HwStepProgressComponent, progress);
  add(HwCarouselComponent, { ...carousel, index: 1, slides });
  add(HwTreeViewComponent, { ...files, expanded: ['documents'] });
  add(HwAccordionComponent, { items: questions });
  const opener = Object.assign(element('button', dialog.title), { type: 'button', className: 'hw-button' });
  main.appendChild(opener);
  const modal = add(HwDialogComponent, dialog, [document.createTextNode(dialogText)]);
  modal.instance.openChange.subscribe((open) => modal.setInput('open', open));
  opener.addEventListener('click', () => { modal.setInput('open', true); });
  add(HwMenuComponent, { ...menu, triggerLabel: menuTrigger });
  add(HwComboboxComponent, city);
  add(HwDatePickerComponent, { ...appointment, value: day });
  app.tick();
}

// The spec imports this module as well; there, Angular renders in a document of the server.
if (typeof document !== 'undefined') {
  void createApplication({ providers: [provideZonelessChangeDetection()] }).then((app) => {
    document.querySelector('main')!.replaceChildren();
    render(app);
  });
}
