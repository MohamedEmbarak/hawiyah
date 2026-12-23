import { defineComponent, h, mergeProps, ref } from 'vue';
import type { SlotsType } from 'vue';
import { controlAttributes, fieldDecorationProps, renderField, useFieldControl } from './field.js';
import { controlHandle, useFormReset } from './shared.js';
import type { PlainSlot } from './shared.js';

export const FileUpload = defineComponent({
  name: 'HwFileUpload', inheritAttrs: false, props: fieldDecorationProps,
  emits: { 'update:files': (_files: File[]) => true },
  slots: Object as SlotsType<{ default?: PlainSlot }>,
  setup(props, { attrs, slots, emit, expose }) {
    const element = ref<HTMLInputElement>();
    const field = useFieldControl(props, attrs, { element });
    // Files held after the last change: a reset notifies [] only when there were some.
    let held = 0;
    useFormReset(element, () => { if (held) emit('update:files', []); held = 0; });
    expose(controlHandle(element));
    return () => renderField(field.value, slots, [h('input', mergeProps(attrs, controlAttributes(field.value), { ref: element, class: 'hw-input', type: 'file', onChange: (event: Event) => {
      const files = Array.from((event.target as HTMLInputElement).files ?? []); held = files.length; emit('update:files', files);
    } })), slots.default?.()], { root: { class: 'hw-upload' } });
  },
});
