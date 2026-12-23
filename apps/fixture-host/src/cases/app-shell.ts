// app-shell: the frame of a page with a header, two side areas around the main region, and a footer. The address chooses:
// `sticky` is the value of that prop, `side=end` puts the sidebar on the other side, `width` is the width of both side areas,
// `gap` the space between the regions, `without` names regions that are left out and `long` those that are longer than the
// window. The sidebar holds links, the other side area holds text alone.
import { element, shell, treeCase, type TreeNode } from '../shared/layout-tree';

export default treeCase(({ t, adapter, params }) => {
  const named = (name: string) => (params.get(name) ?? '').split(',');
  const long = named('long'), without = named('without'), width = params.get('width') ?? undefined;
  const lines = (region: string) => Array.from({ length: long.includes(region) ? 40 : 2 }, (_, index) => index + 1);
  const link = (label: string, attributes: Record<string, string> = {}) => element('a', { class: 'hw-link', href: '#here', ...attributes }, label);
  const list = (name: string, ...items: TreeNode[]) => element('nav', { 'aria-label': name }, element('ul', { role: 'list', style: 'margin: 0; padding: 0; list-style: none; display: grid; gap: 0.5rem' }, ...items.map((item) => element('li', {}, item))));
  const regions = {
    header: list(t('Portal', 'البوابة'), link(t('Home', 'الرئيسية'))),
    sidebar: list(t('Requests', 'الطلبات'), ...lines('sidebar').map((number) => link(`${t('Request', 'الطلب')} ${number}`, number === lines('sidebar').length ? { 'aria-current': 'page' } : {}))),
    aside: element('div', {}, ...lines('aside').map((number) => element('p', {}, `${t('Answer', 'الإجابة')} ${number}`))),
    footer: element('p', { style: 'margin: 0' }, t('Rights reserved', 'الحقوق محفوظة')),
  };
  return [shell('shell', {
    mainId: `content-${adapter}`, skipLabel: t('Skip to the content', 'انتقل إلى المحتوى'), sidebarLabel: t('Your requests', 'طلباتك'), asideLabel: t('Help', 'المساعدة'),
    ...(params.has('sticky') && { sticky: params.get('sticky') as 'all' }), ...(params.has('side') && { side: params.get('side') as 'end' }), ...(params.has('gap') && { gap: params.get('gap')! }),
    ...(width && { sidebarWidth: width, asideWidth: width }),
  }, Object.fromEntries(Object.entries(regions).filter(([name]) => !without.includes(name))), [
    element('h1', { style: 'margin: 0' }, t('Request 2', 'الطلب 2')),
    ...lines('main').map((number) => element('p', {}, `${t('Document', 'المستند')} ${number} `, link(`${t('Open', 'فتح')} ${number}`))),
  ])];
});
