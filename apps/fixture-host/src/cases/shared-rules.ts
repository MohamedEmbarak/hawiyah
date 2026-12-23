// shared-rules: the rules of foundations.css that several components share. A box of the size of an icon without a mark and
// with one: a count, a long count, a dot, and both counts with the class of a badge; an icon with a count in a link and in a
// button. A coloured surface, with a light card and an open menu on it. The footer in both themes. At the end a long page
// with a heading and a link far below, for what stays at the edges of the window. The rules are CSS alone, so one adapter
// shows them all.
import { html, type FixtureCase } from '../host';

const box = (name: string, mark = '') => `<span data-look="${name}" style="display: inline-block; inline-size: 20px; block-size: 20px">${mark}</span>`;
const probe = (name: string) => `<i data-probe="${name}"></i>`;

export default {
  vanilla: (root, { t }) => {
    html(root, `
      <div class="fixture-row" style="padding: 1rem">
        ${box('none')}
        ${box('count', '<span class="hw-indicator-mark" aria-hidden="true">3</span>')}
        ${box('long', '<span class="hw-indicator-mark" aria-hidden="true">99+</span>')}
        ${box('dot', '<span class="hw-indicator-mark" data-dot></span>')}
        ${box('badge', '<span class="hw-indicator-mark hw-badge" data-tone="danger" data-size="sm" aria-hidden="true">3</span>')}
        ${box('badge-long', '<span class="hw-indicator-mark hw-badge" data-tone="danger" data-size="sm" aria-hidden="true">99+</span>')}
        <a class="hw-link" href="#below" data-look="link" aria-label="${t('Messages, 3 new', 'الرسائل، 3 جديدة')}"><span class="hw-icon" data-icon="message-01" aria-hidden="true"></span><span class="hw-indicator-mark" aria-hidden="true">3</span></a>
        <button class="hw-button hw-icon-button" type="button" data-variant="outline" data-look="button" aria-label="${t('Messages, 3 new', 'الرسائل، 3 جديدة')}"><span class="hw-icon" data-icon="message-01" aria-hidden="true"></span><span class="hw-indicator-mark" aria-hidden="true">3</span></button>
      </div>
      <div data-look="surface" data-on-color="true" style="padding: 1rem; background: var(--hw-color-primary); color: var(--hw-color-on-primary)">
        ${t('Services', 'الخدمات')} ${probe('surface')}
        <div data-on-color="false" style="padding: 1rem; background: var(--hw-color-surface); color: var(--hw-color-text)">${t('A card', 'بطاقة')} ${probe('card')}</div>
        <div class="hw-menu"><div class="hw-menu-content" style="position: static">${t('A menu', 'قائمة')} ${probe('menu')}</div></div>
      </div>
      <footer class="hw-portal-footer" data-look="footer"><p>${t('Rights reserved', 'الحقوق محفوظة')}</p>${probe('footer')}</footer>
      <div data-hw-theme="hawiyah"><footer class="hw-portal-footer" data-look="footer-hawiyah"><p>${t('Rights reserved', 'الحقوق محفوظة')}</p>${probe('footer-hawiyah')}</footer></div>
      <div style="block-size: 150vh"></div>
      <h3 id="below" style="margin: 0">${t('Fees', 'الرسوم')}</h3>
      <p><a class="hw-link" id="next" href="#below">${t('How fees are paid', 'طريقة سداد الرسوم')}</a></p>
      <div style="block-size: 150vh"></div>`);
    return () => root.replaceChildren();
  },
} satisfies FixtureCase;
