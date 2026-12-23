// layout-columns: a main column with a narrower one beside it, on either side. The narrow column of the first one stays in
// view and is longer than the window; that of the second one is short.
import { element, layout, treeCase, type TreeNode } from '../shared/layout-tree';

export default treeCase(({ t }) => {
  const line = t('The establishment keeps a copy of each document for the time that the regulation names.', 'تحتفظ المنشأة بنسخة من كل مستند طوال المدة التي تنص عليها اللائحة.');
  const lines = (count: number): TreeNode[] => Array.from({ length: count }, () => element('p', {}, line));
  const links = (count: number): TreeNode[] => Array.from({ length: count }, (_, index) => element('a', { class: 'hw-link', href: '#columns' }, `${t('Document', 'المستند')} ${index + 1}`));
  return [
    layout('Columns', 'main-aside', { template: 'main-aside', sticky: true }, [
      layout('Stack', 'main', {}, lines(50)),
      layout('Stack', 'aside', { as: 'aside', padding: 1 }, links(40), { 'aria-label': t('Documents', 'المستندات') }),
    ]),
    layout('Columns', 'aside-main', { template: 'aside-main', sticky: true, gap: 4, collapseAt: 'md' }, [
      layout('Stack', 'aside-first', { as: 'aside' }, links(2), { 'aria-label': t('Contact', 'التواصل') }),
      layout('Stack', 'main-second', {}, lines(12)),
    ]),
    layout('Columns', 'equal', { template: 'equal', columns: { base: 1, md: 2 } }, lines(2)),
  ];
});
