import { defineComponent, h, mergeProps, onUpdated, ref, shallowRef, watchPostEffect, type PropType } from 'vue';
import { fileUploadProgress, prepareRemovalFocus, type FileUploadItem } from '@hawiyah/core';
import { createFileUploadAnnouncer, type FileUploadStatus } from '@hawiyah/core/internal';
import { Button } from './button.js';
import { listener, listens, needText, optionalText, rootLabel, textOf, useSettings } from './shared.js';

/** The files are application state: a button reports the id, and the application changes `files`.
 * A button that disappears hands focus to the same button of the next file, else of the previous one, else to the list. */
export const FileUploadList = defineComponent({
  name: 'HwFileUploadList',
  inheritAttrs: false,
  props: {
    files: { type: Array as PropType<readonly FileUploadItem[]>, required: true },
    /** Names the list; an application aria-label or aria-labelledby replaces it. */
    label: String,
    /** Status texts. Each is needed only while a file has that status and no `message`. */
    selectedLabel: String, uploadingLabel: String, completeLabel: String, errorLabel: String,
    /** Texts of the two buttons, and their accessible names, which also name the file. */
    removeLabel: String, retryLabel: String,
    getRemoveLabel: [String, Function] as PropType<string | ((name: string) => string)>,
    getRetryLabel: [String, Function] as PropType<string | ((name: string) => string)>,
    /** Accessible name of the progress bar of one file. Required while a file is uploading. */
    getProgressLabel: [String, Function] as PropType<string | ((name: string) => string)>,
    disabled: Boolean,
    // A listener is also a rendering input: a button is rendered only while @remove / @retry is bound.
    onRemove: listener<[id: string]>(), onRetry: listener<[id: string]>(),
  },
  setup(props, { attrs, emit }) {
    const list = ref<HTMLElement>(), announced = shallowRef<readonly FileUploadStatus[]>([]), announce = createFileUploadAnnouncer();
    let pending: (() => void) | undefined;
    const settings = useSettings(), need = (name: string, value: string | undefined, when: string) => needText('FileUploadList', name, value, when, settings);
    const statusText = (file: FileUploadItem) => optionalText(file.message) ?? need(`${file.status}Label`, props[`${file.status}Label`], `a file has the status "${file.status}" and no message`);
    // After every render: the application may take the file away only after its server has answered.
    onUpdated(() => pending?.());
    watchPostEffect(() => { announced.value = announce(props.files.map(file => ({ id: file.id, name: file.name, status: file.status, text: statusText(file), message: file.message }))); });
    const act = (event: MouseEvent, control: string, notify: () => void) => {
      if (list.value) pending = prepareRemovalFocus(list.value, event.currentTarget as HTMLElement, { item: ':scope > li', control, fallback: list.value });
      notify();
    };
    return () => {
      const { 'aria-label': _name, 'aria-labelledby': labelledBy, 'aria-describedby': describedBy, ...rest } = attrs;
      return h('div', mergeProps(rest, { class: 'hw-file-upload-list' }), [
        h('ul', { ref: list, class: 'hw-upload-list', role: 'list', tabindex: listens(props.onRemove) || listens(props.onRetry) ? -1 : undefined, 'aria-label': rootLabel('FileUploadList', props.label, attrs), 'aria-labelledby': labelledBy as string | undefined, 'aria-describedby': describedBy as string | undefined }, props.files.map(file => h('li', { key: file.id, class: 'hw-upload-item', 'data-status': file.status, 'data-message': file.message ? true : undefined }, [
          h('span', { class: 'hw-upload-name' }, file.href ? h('a', { class: 'hw-link', href: file.href }, h('bdi', file.name)) : h('bdi', file.name)),
          file.size ? h('span', { class: 'hw-file-size' }, file.size) : null,
          h('span', { class: 'hw-upload-status' }, statusText(file)),
          file.status === 'uploading' ? h('progress', { max: 100, value: fileUploadProgress(file.progress), 'aria-label': textOf('FileUploadList', 'getProgressLabel', props.getProgressLabel, [file.name], 'a file is uploading') }) : null,
          listens(props.onRetry) && file.status === 'error' ? h(Button, { variant: 'ghost', size: 'sm', class: 'hw-upload-retry', 'data-hw-retry': '', disabled: props.disabled, 'aria-label': textOf('FileUploadList', 'getRetryLabel', props.getRetryLabel, [file.name], 'a retry listener is bound'), onClick: (event: MouseEvent) => act(event, '[data-hw-retry]', () => emit('retry', file.id)) }, () => need('retryLabel', props.retryLabel, 'a retry listener is bound')) : null,
          listens(props.onRemove) && file.removable !== false ? h(Button, { variant: 'ghost', size: 'sm', class: 'hw-upload-remove', 'data-hw-remove': '', disabled: props.disabled, 'aria-label': textOf('FileUploadList', 'getRemoveLabel', props.getRemoveLabel, [file.name], 'a remove listener is bound'), onClick: (event: MouseEvent) => act(event, '[data-hw-remove]', () => emit('remove', file.id)) }, () => need('removeLabel', props.removeLabel, 'a remove listener is bound')) : null,
        ]))),
        h('div', { class: 'hw-sr-only', role: 'status' }, announced.value.map(file => h('p', { key: file.id }, [h('bdi', file.name), ` ${file.text}`]))),
      ]);
    };
  },
});
