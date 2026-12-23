import { defineComponent, h, mergeProps, ref } from 'vue';
import { decorationProps, useFailedSubmission, useField, useFormReset } from './shared.js';
import { decorate } from './field.js';

export const FileUpload = defineComponent({
  name: 'HwFileUpload', inheritAttrs: false, props: decorationProps,
  emits: { 'update:files': (_files: File[]) => true },
  setup(props, { attrs, slots, emit, expose }) {
    const field = useField(props, attrs);
    const element = ref<HTMLInputElement>();
    useFailedSubmission(element, field.failed);
    // Files held after the last change: a reset notifies [] only when there were some.
    let held = 0;
    useFormReset(element, () => { if (held) emit('update:files', []); held = 0; });
    expose({ element, focus: () => element.value?.focus() });
    return () => decorate(props, field.id.value, [h('input', mergeProps(attrs, field.controlAttrs.value, { ref: element, class: 'hw-input', type: 'file', onChange: (event: Event) => {
      const files = Array.from((event.target as HTMLInputElement).files ?? []); held = files.length; emit('update:files', files);
    } })), slots.default?.()], 'hw-upload');
  },
});
