import { layoutStyles } from '@hawiyah/core';
import { enhance } from '@hawiyah/vanilla';
import { hookMarkup } from '../../../../packages/vanilla/test/fixtures/hook-markup';
import { appointment, carousel, cells, city, day, dialog, dialogText, files, menu, menuTrigger, progress, questions, rating, slides } from './content';

const cards = cells.map((cell) => `<p>${cell}</p>`).join('');
const button = (label: string, attributes = '') => `<button class="hw-button" type="button" data-variant="secondary" data-size="md" ${attributes}>${label}</button>`;
/** The page as a server writes it, with the values that no controller sets in style attributes. */
export const page = `
<div class="hw-grid" style="--hw-layout-columns: 3">${cards}</div>
<div class="hw-grid request-cards">${cards}</div>
<div class="hw-rating-display" role="img" aria-label="${rating.getValueLabel(rating.value, rating.max)}"><span class="hw-rating-stars" aria-hidden="true">${[100, 100, 100, 50, 0].map((fill) => `<span class="hw-rating-star">★<span class="hw-rating-fill" style="--hw-rating-fill: ${fill}%"></span></span>`).join('')}</span></div>
<div class="hw-stepper-responsive" data-display="radial" data-hw="step-progress" data-hw-label="${progress.label}" data-hw-complete-label="${progress.completeLabel}" data-hw-upcoming-label="${progress.upcomingLabel}" data-hw-progress-label="${progress.getProgressLabel('{position}' as never, '{total}' as never)}">
  <ol class="hw-stepper">${progress.items.map(({ value, label }) => `<li class="hw-step" data-hw-value="${value}"${value === progress.current ? ' aria-current="step"' : ''}><span>${label}</span></li>`).join('')}</ol>
  <div class="hw-stepper-mobile"><span class="hw-stepper-ring"></span><div class="hw-stepper-summary"></div></div>
</div>
<section class="hw-carousel" data-hw="carousel" data-hw-index="1" aria-label="${carousel.label}" data-hw-slide-label="${carousel.getSlideLabel('{position}' as never, '{total}' as never)}" data-hw-empty-label="${carousel.emptyLabel}">
  <div class="hw-carousel-viewport hw-carousel-slides"><div class="hw-carousel-track">${slides.map(({ content }) => `<div class="hw-carousel-slide" data-hw-slide>${content}</div>`).join('')}</div></div>
  <div class="hw-carousel-controls">
    <div class="hw-carousel-pagination" role="group" aria-label="${carousel.indicatorsLabel}">${slides.map((_, index) => `<button class="hw-carousel-dot" type="button" data-hw-carousel-dot="${index}"></button>`).join('')}</div>
    <div class="hw-carousel-arrows"><button class="hw-button hw-carousel-arrow" type="button" data-hw-previous aria-label="${carousel.previousLabel}"></button><button class="hw-button hw-carousel-arrow" type="button" data-hw-next aria-label="${carousel.nextLabel}"></button></div>
    <span class="hw-carousel-status hw-sr-only" data-hw-carousel-status></span>
  </div>
</section>
<ul class="hw-tree-view" data-hw="tree-view" aria-label="${files.label}" data-hw-expand-label="Expand {label}" data-hw-collapse-label="Collapse {label}">
  <li class="hw-tree-item" role="treeitem" aria-level="1" aria-expanded="true" data-hw-value="documents"><button class="hw-tree-toggle" type="button" data-hw-tree-toggle></button><span data-hw-tree-label>${files.items[0]!.label}</span></li>
  <li class="hw-tree-item" role="treeitem" aria-level="2" data-hw-value="form"><span data-hw-tree-label>${files.items[0]!.children[0]!.label}</span></li>
</ul>
<div class="hw-accordion" data-hw="accordion">${questions.map(({ value, title, content }) => `<details class="hw-accordion-item" data-hw-value="${value}"><summary class="hw-accordion-trigger"><h3 class="hw-accordion-heading">${title}</h3></summary><div class="hw-accordion-content">${content}</div></details>`).join('')}</div>
${button(dialog.title, 'data-hw-dialog-open="new-request"')}
<dialog class="hw-dialog" id="new-request" data-hw="dialog" aria-labelledby="new-request-title"><header class="hw-dialog-header"><h2 id="new-request-title">${dialog.title}</h2>${button(dialog.closeLabel, 'data-hw-dialog-close')}</header><div class="hw-dialog-body">${dialogText}</div></dialog>
<div class="hw-menu" data-hw="menu">${button(menuTrigger, 'data-hw-trigger')}<div class="hw-menu-content" role="menu" aria-label="${menu.label}" data-hw-panel hidden>${menu.items.map(({ value, label }) => `<button class="hw-menu-item" type="button" role="menuitem" data-hw-value="${value}">${label}</button>`).join('')}</div></div>
<div class="hw-field"><label class="hw-label" for="city">${city.label}</label><div class="hw-combobox" data-hw="combobox" data-hw-results-message="{count} cities"><input class="hw-input" id="city" type="text" autocomplete="off" data-hw-combobox-input><input type="hidden" name="city" value="" data-hw-combobox-value><ul class="hw-listbox" data-hw-combobox-list hidden>${city.options.map(({ value, label }) => `<li class="hw-option" role="option" data-hw-value="${value}">${label}</li>`).join('')}</ul></div></div>
<div class="hw-date-picker" data-hw="date-picker" data-hw-locale="${appointment.locale}" data-hw-previous-label="${appointment.previousLabel}" data-hw-next-label="${appointment.nextLabel}" data-hw-calendar-system-label="${appointment.calendarSystemLabel}" data-hw-gregorian-label="${appointment.gregorianLabel}" data-hw-hijri-label="${appointment.hijriLabel}" data-hw-range-label="${appointment.rangeLabel}" data-hw-invalid-message="${appointment.invalidMessage}" data-hw-unsupported-message="${appointment.unsupportedMessage}">
  <label class="hw-label" for="appointment">${appointment.label}</label>
  <div class="hw-date-picker-control"><input class="hw-input" id="appointment" type="text" value="${day}" data-hw-date-input><button type="button" aria-label="${appointment.openLabel}" data-hw-date-trigger></button></div>
  <dialog class="hw-dialog" aria-label="${appointment.calendarLabel}" data-hw-date-dialog><header class="hw-dialog-header">${button(appointment.closeLabel, 'data-hw-date-close')}</header><div class="hw-dialog-body"><div class="hw-calendar" data-hw-date-calendar></div></div></dialog>
</div>`;

if (typeof document !== 'undefined') {
  const main = document.querySelector('main')!;
  if (location.hash === '#hooks') {
    main.innerHTML = Object.entries(hookMarkup).map(([name, markup]) => markup(name)).join('');
    // A value that the page sets itself, which every controller leaves there.
    for (const element of main.querySelectorAll<HTMLElement>('*')) element.style.setProperty('--page-value', '1');
  } else if (!main.hasChildNodes()) {
    // Without style attributes a script of the page sets the values that no controller sets.
    main.innerHTML = page.replaceAll(/ style="[^"]*"/gu, '');
    const set = (selector: string, styles: object) => { for (const [name, value] of Object.entries(styles)) main.querySelector<HTMLElement>(selector)!.style.setProperty(name, String(value)); };
    set('.hw-grid', layoutStyles({ columns: cells.length }));
    set('.hw-rating-star:nth-child(4) .hw-rating-fill', { '--hw-rating-fill': '50%' });
  }
  Object.assign(window, { release: enhance(document) });
}
