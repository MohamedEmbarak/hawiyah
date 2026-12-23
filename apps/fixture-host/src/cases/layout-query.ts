// layout-query: layouts with steps inside elements of 30, 50 and 70rem that count their own width, in a window of 90rem. One
// container stands in another, one is the body of a dialog, and the last grid stands outside and counts the window.
import { element, layout, treeCase, type TreeNode } from '../shared/layout-tree';

export default treeCase(({ t }) => {
  const word = t('Part', 'جزء'), texts = (count: number): TreeNode[] => Array.from({ length: count }, (_, index) => element('p', {}, `${word} ${index + 1}`));
  const columns = { base: 1, sm: 2, lg: 3 } as const;
  const parts = (size: string): TreeNode[] => [
    layout('Grid', `grid-${size}`, { columns, gap: { base: 2, md: 6 } }, [layout('GridItem', `item-${size}`, { span: { sm: 2, lg: 3 } }, texts(1)), ...texts(2)]),
    layout('Sidebar', `sidebar-${size}`, { sidebarWidth: '8rem' }, texts(2)),
    layout('Sidebar', `sidebar-end-${size}`, { sidebarWidth: '8rem', side: 'end' }, texts(2)),
    layout('Columns', `columns-${size}`, { template: 'main-aside' }, texts(2)),
    layout('Stack', `stack-${size}`, { direction: { base: 'column', md: 'row' }, dividers: true }, texts(2)),
    element('p', { 'data-part': `below-${size}`, 'data-hw-hide-below': 'md' }, word),
    element('p', { 'data-part': `from-${size}`, 'data-hw-hide-from': 'md' }, word),
  ];
  return [
    ...['30', '50', '70'].map((size) => layout('Container', `box-${size}`, { maxWidth: `${size}rem`, queryContainer: true }, parts(size))),
    // The container itself follows what is around it: here the outer one.
    layout('Container', 'outer', { maxWidth: '70rem', queryContainer: true }, [
      layout('Stack', 'around', { direction: { base: 'column', lg: 'row' } }, [
        layout('Container', 'inner', { maxWidth: '30rem', queryContainer: true, padding: { base: 0, lg: 4 } }, [layout('Grid', 'grid-inner', { columns }, texts(3))]),
      ]),
    ]),
    layout('Container', 'around-dialog', { maxWidth: '50rem', queryContainer: true }, [
      element('dialog', { class: 'hw-dialog', 'data-part': 'dialog', 'aria-label': t('Request', 'الطلب') }, layout('Stack', 'dialog-body', { queryContainer: true }, [layout('Grid', 'grid-dialog', { columns }, texts(3))])),
    ]),
    layout('Grid', 'grid-window', { columns }, texts(3)),
  ];
});
