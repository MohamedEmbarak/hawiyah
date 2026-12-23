// layout: every layout with its values at each step of the window, the cells of a grid, lists and forms, the space between
// texts of the browser's own look, containers, lines between children, what is hidden by width, and the tones of a section.
import { element, layout, treeCase, type TreeNode } from '../shared/layout-tree';

export default treeCase(({ t, adapter }) => {
  const words = [t('First', 'الأول'), t('Second', 'الثاني'), t('Third', 'الثالث')];
  const texts = (count = 3): TreeNode[] => words.slice(0, count).map((word) => element('p', {}, word));
  const link = (word: string) => element('a', { class: 'hw-link', href: '#layout' }, word);
  // 75 characters, the longest line of a comfortable text.
  const line = t('A request is read by a specialist, who answers it within three working days.', 'يقرأ الطلب مختص في الجهة ثم يرد عليه خلال ثلاثة أيام عمل من تاريخ تقديمه كاملا');
  const field = (name: string, label: string) => [element('label', { class: 'hw-label', for: `${adapter}-${name}` }, label), element('input', { class: 'hw-input', id: `${adapter}-${name}`, name })];
  const steps = {
    align: { base: 'start', sm: 'center', md: 'end', lg: 'baseline', xl: 'stretch' }, justify: { base: 'start', sm: 'center', md: 'end', lg: 'between', xl: 'evenly' },
    wrap: { base: false, sm: true, md: false, lg: true, xl: false }, gap: { base: 1, sm: 2, md: 3, lg: 4, xl: 5 },
  } as const;
  return [
    layout('Stack', 'stack', { ...steps, direction: { base: 'column', sm: 'row', md: 'column', lg: 'row', xl: 'column' } }, [layout('Stack', 'nested', {}, texts(2)), ...texts(2)]),
    layout('Inline', 'inline', steps, texts()),
    layout('Grid', 'steps-grid', { ...steps, columns: { base: 1, sm: 2, md: 3, lg: 4, xl: 5 } }, texts()),
    layout('Columns', 'steps-columns', steps, texts()),
    layout('Grid', 'axes', { gap: 4, rowGap: { md: 6 }, columnGap: { base: 2, lg: 8 }, padding: 2, paddingBlock: { sm: 5 }, paddingInline: { lg: '3rem' }, columns: 2 }, texts()),
    layout('Stack', 'plain', { gap: '1rem 2rem', padding: { base: 2, md: 4 } }, texts(2)),
    layout('Grid', 'grid', { columns: { base: 1, sm: 2, lg: 4 }, gap: 2 }, [
      layout('GridItem', 'grows', { span: { base: 1, sm: 2, lg: 3 } }, texts(1)),
      layout('GridItem', 'too-wide', { span: 3 }, texts(1)),
      layout('GridItem', 'starts', { start: 2 }, texts(1)),
      layout('GridItem', 'row-then-end', { span: { base: 'full', lg: 2 }, start: { lg: 3 } }, texts(1)),
      layout('GridItem', 'too-far', { start: 9, span: 2 }, texts(1)),
      layout('GridItem', 'holder', { span: 2 }, [layout('Grid', 'inner', { columns: 3 }, [layout('GridItem', 'inner-item', { span: 2 }, texts(1)), layout('GridItem', 'inner-plain', {}, texts(1))])]),
    ]),
    layout('Grid', 'adaptive', { minItemWidth: '12rem' }, [layout('GridItem', 'adaptive-item', { span: 2 }, texts(1)), layout('GridItem', 'adaptive-full', { span: 'full' }, texts(1)), ...texts()]),
    layout('Grid', 'form', { as: 'form', columns: { base: 1, sm: 4 } }, [
      layout('GridItem', 'name', { span: { sm: 3 } }, field('name', t('Name of the establishment as it stands in the licence', 'اسم المنشأة كما هو مدون في الرخصة'))),
      layout('GridItem', 'number', {}, field('number', t('Number', 'الرقم'))),
      layout('GridItem', 'address', { span: 'full' }, field('address', t('Address', 'العنوان'))),
    ], { 'aria-label': t('Establishment', 'المنشأة') }),
    layout('Stack', 'list', { as: 'ul' }, words.map((word) => element('li', {}, word))),
    layout('Grid', 'ordered', { as: 'ol', columns: 2 }, words.map((word) => element('li', {}, word))),
    layout('Stack', 'group', { as: 'fieldset', gap: 2 }, [element('legend', {}, t('Contact', 'التواصل')), ...field('mail', t('E-mail', 'البريد الإلكتروني'))]),
    layout('Stack', 'texts', { gap: 4 }, [element('p', {}, words[0]!), element('h3', {}, words[1]!), element('ul', {}, element('li', {}, words[2]!)), element('blockquote', {}, line)]),
    layout('Section', 'section', { label: t('Summary', 'الملخص') }, [element('h3', {}, words[0]!), element('p', {}, line), element('p', {}, line)]),
    layout('Section', 'muted', { tone: 'muted' }, [element('h3', {}, t('Muted', 'هادئ')), element('p', {}, line)]),
    layout('Section', 'brand', { tone: 'brand' }, [element('h3', {}, t('Brand', 'علامة')), element('p', {}, line, ' ', link(t('Read more', 'المزيد')))]),
    layout('Container', 'narrow', { size: 'narrow' }, [element('p', {}, element('span', { 'data-part': 'line' }, line))]),
    layout('Container', 'default', {}, texts(1)),
    layout('Container', 'fluid', { size: 'fluid' }, texts(1)),
    layout('Container', 'own-width', { size: 'fluid', maxWidth: '20rem' }, texts(1)),
    layout('AspectRatio', 'cover', { ratio: 4 }, [element('video', { 'aria-hidden': 'true' })]),
    layout('AspectRatio', 'contain', { ratio: 4, fit: 'contain' }, [element('video', { 'aria-hidden': 'true' })]),
    layout('Sidebar', 'sidebar', { sidebarWidth: '10rem' }, [element('nav', { 'aria-label': t('Parts', 'الأجزاء') }, link(words[0]!)), ...texts(1)]),
    layout('Sidebar', 'sidebar-end', { sidebarWidth: '10rem', side: 'end', collapseAt: 'lg' }, [element('aside', { 'aria-label': t('Help', 'المساعدة') }, link(words[1]!)), ...texts(1)]),
    layout('Stack', 'lines', { dividers: true, gap: 4 }, [element('p', {}, words[0]!), element('p', { hidden: '' }, words[1]!), element('p', {}, words[2]!), element('p', {}, words[0]!)]),
    layout('Stack', 'lines-after-hidden', { dividers: true, gap: 4 }, [element('p', { hidden: '' }, words[0]!), ...texts(2)]),
    layout('Stack', 'lines-by-width', { dividers: true, gap: 4 }, [element('p', { 'data-hw-hide-below': 'md' }, words[0]!), ...texts(2)]),
    layout('Stack', 'lines-turning', { dividers: true, direction: { base: 'column', md: 'row' }, gap: 6, rowGap: 2 }, texts()),
    layout('Inline', 'lines-row', { dividers: true }, texts()),
    layout('Stack', 'lines-nested', { dividers: true, gap: 4 }, [layout('Inline', 'lines-inner', { dividers: true, gap: 8 }, texts(2)), layout('Inline', 'lines-inner-second', { dividers: true, gap: 8 }, texts(2))]),
    layout('Stack', 'rule', { gap: 4 }, [element('p', {}, words[0]!), layout('Divider', ''), element('p', {}, words[1]!)]),
    layout('Inline', 'rule-row', { gap: 4 }, [element('p', {}, words[0]!), layout('Divider', '', { orientation: 'vertical' }), element('p', {}, words[1]!)]),
    layout('Inline', 'row', { wrap: false }, [element('p', {}, words[0]!), layout('Spacer', 'space', { gap: 6 }), element('p', {}, words[1]!)]),
    layout('Stack', 'widths', {}, (['sm', 'md', 'lg', 'xl'] as const).flatMap((step) => [
      layout('Stack', `below-${step}`, { hideBelow: step }, [link(`${words[0]!} ${step}`)]), layout('Inline', `from-${step}`, { hideFrom: step }, [link(`${words[1]!} ${step}`)]),
    ])),
    layout('Stack', 'after', {}, [link(t('After the hidden parts', 'بعد الأجزاء المخفية'))]),
  ];
});
