import { createApp, defineComponent, h, nextTick, reactive } from 'vue';
import type { ConfirmOptions } from '@hawiyah/core';
import { ConfirmDialog, useConfirm } from '../src/index';
import { confirmDialogCases, fieldsOf, texts, type ConfirmCase, type MountConfirm, type MountQuestions } from '../../../tests/helpers/confirm-dialog-cases';

const settled = async () => { await nextTick(); await new Promise(resolve => setTimeout(resolve)); await nextTick(); };
const run = async (action: () => unknown) => { action(); await settled(); };
const place = (render: () => unknown) => { const container = document.createElement('div'); document.body.append(container); const app = createApp({ render }); app.mount(container); return async () => { app.unmount(); container.remove(); }; };

const mount: MountConfirm = async first => {
  const log: string[] = [], state = reactive({ open: first.open ?? false, options: first as ConfirmCase });
  const unmount = place(() => {
    const { open: _open, texts: given, content, ...rest } = state.options;
    return [h('button', { id: 'opener', onClick: () => { state.open = true; } }, 'Open'), h('button', { id: 'next' }, 'Next'), h(ConfirmDialog, {
      ...(given === false ? { title: '', description: '', confirmLabel: '' } : texts), ...rest, open: state.open,
      'onUpdate:open': (value: boolean) => { log.push(`open:${value}`); state.open = value; }, onConfirm: (data: FormData) => { log.push(`confirm:${fieldsOf(data)}`); },
    }, { default: () => content ? h('input', { id: 'reason', name: 'reason', required: true }) : undefined })];
  });
  await settled();
  return { log, run, unmount, update: next => run(() => { Object.assign(state.options, next); if (next.open !== undefined) state.open = next.open; }) };
};
const mountQuestions: MountQuestions = async () => {
  const asks: Array<(options: ConfirmOptions) => Promise<boolean>> = [];
  const Asking = defineComponent({ props: { index: { type: Number, required: true } }, setup(props) { const { confirm, dialogProps } = useConfirm(); asks[props.index] = confirm; return () => h(ConfirmDialog, dialogProps.value); } });
  const unmount = place(() => [h('button', { id: 'opener' }, 'Open'), h('button', { id: 'other' }, 'Other'), h(Asking, { index: 0 }), h(Asking, { index: 1 })]); await settled();
  return { run, unmount, ask: (index, options) => asks[index]!(options) };
};
confirmDialogCases('Vue', mount, mountQuestions);
