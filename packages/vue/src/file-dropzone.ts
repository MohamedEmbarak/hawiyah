import { computed, defineComponent, h, mergeProps, ref } from "vue";
import type { PropType, SlotsType } from "vue";
import { evaluateFileSelection } from "@hawiyah/core";
import { isDisabled, isFileDrag, reportViolation } from "@hawiyah/core/internal";
import { controlAttributes, fieldDecorationProps, fieldStateProps, renderField, useFieldControl } from "./field.js";
import { controlHandle, needText, optionalText, ownText, textOf, useFormReset, useSettings } from "./shared.js";
import type { PlainSlot } from "./shared.js";

export const FileDropzone = defineComponent({
  name: "HwFileDropzone",
  inheritAttrs: false,
  props: {
    ...fieldDecorationProps,
    ...fieldStateProps,
    accept: String,
    multiple: Boolean,
    /** Largest accepted file in bytes. */
    maxSize: Number,
    dropLabel: String,
    getSelectedMessage: [String, Function] as PropType<string | ((files: readonly File[]) => string)>,
    /** Error text for a rejected batch; required when accept or maxSize is set. */
    getRejectedMessage: [String, Function] as PropType<string | ((rejected: readonly File[]) => string)>,
  },
  emits: {
    "update:files": (_files: File[]) => true,
    reject: (_files: File[]) => true,
  },
  slots: Object as SlotsType<{ default?: PlainSlot }>,
  setup(props, { attrs, emit, slots, expose }) {
    const element = ref<HTMLInputElement>();
    // The instruction describes the input; the field label (label, a parent Field or ARIA attributes) names it.
    const settings = useSettings(), dropLabel = computed(() => needText("FileDropzone", "dropLabel", props.dropLabel, undefined, settings));
    const field = useFieldControl(props, attrs, { element, component: "FileDropzone", part: () => dropLabel.value && "instruction" });
    const root = ref<HTMLElement>();
    const dragging = ref(false);
    const selection = ref<File[]>([]);
    // The files of the last rejected batch; the rejection applies until an accepted batch or a reset.
    const rejected = ref<File[]>([]);
    useFormReset(element, () => {
      if (selection.value.length) emit("update:files", []);
      selection.value = [];
      rejected.value = [];
    });
    expose(controlHandle(element));
    const unavailable = () => field.value.disabled || field.value.readOnly || !element.value || isDisabled(element.value);
    const select = (list: FileList | null, drop = false) => {
      if (unavailable() || !list) return;
      const files = Array.from(list);
      // A batch replaces the selection; a batch with any rejected file leaves the dropzone empty.
      const result = evaluateFileSelection(files, { accept: props.accept, multiple: props.multiple, maxSize: props.maxSize });
      if (result.rejected.length) {
        if (element.value) element.value.value = "";
        // The rejection is reported before the emptied selection, in every adapter.
        const held = selection.value.length > 0;
        selection.value = [];
        rejected.value = result.rejected;
        emit("reject", result.rejected);
        if (held) emit("update:files", []);
        return;
      }
      if (drop && element.value) {
        // A browser that refuses the assignment keeps the previous selection and nothing is notified.
        try { element.value.files = list; } catch { return; }
        if (element.value.files?.length !== files.length) return;
      }
      const changed = selection.value.length > 0 || files.length > 0;
      selection.value = files;
      rejected.value = [];
      if (changed) emit("update:files", files);
    };
    return () => {
      const { id, disabled, readOnly } = field.value, selectedMessage = ownText("FileDropzone", "getSelectedMessage", props.getSelectedMessage);
      const restricted = Boolean(props.accept) || props.maxSize != null;
      if (restricted) needText("FileDropzone", "getRejectedMessage", props.getRejectedMessage, "accept or maxSize is set");
      const message = props.error || !rejected.value.length ? undefined
        : textOf("FileDropzone", "getRejectedMessage", props.getRejectedMessage, [rejected.value], restricted ? "accept or maxSize is set" : "a selection was rejected");
      const reported = rejected.value.length ? reportViolation(field.value, message) : field.value;
      return renderField(
        reported,
        slots,
        [
          dropLabel.value && h("p", { id: `${id}-instruction`, class: "hw-file-dropzone-instruction" }, dropLabel.value),
          h(
            "input",
            mergeProps(attrs, controlAttributes(reported), {
              ref: element,
              class: "hw-input",
              type: "file",
              readonly: undefined,
              accept: props.accept,
              multiple: props.multiple,
              "aria-disabled": readOnly ? "true" : attrs["aria-disabled"],
              onClick: (event: MouseEvent) => {
                if (readOnly) event.preventDefault();
              },
              onKeydown: (event: KeyboardEvent) => {
                if (readOnly && (event.key === " " || event.key === "Enter")) event.preventDefault();
              },
              onChange: (event: Event) =>
                select((event.target as HTMLInputElement).files),
            }),
          ),
          selectedMessage && h("p", { role: "status" }, selection.value.length ? optionalText(selectedMessage(selection.value)) : undefined),
          slots.default?.(),
        ],
        { root: {
          ref: root,
          class: "hw-file-dropzone",
          "data-state": dragging.value ? "dragging" : rejected.value.length && !disabled || reported.parts.error !== undefined ? "error" : undefined,
          "data-hw-readonly": readOnly ? "true" : undefined,
          onDragover: (event: DragEvent) => {
            if (!isFileDrag(event.dataTransfer)) return;
            event.preventDefault();
            const blocked = unavailable();
            if (event.dataTransfer) event.dataTransfer.dropEffect = blocked ? "none" : "copy";
            dragging.value = !blocked;
          },
          onDragleave: (event: DragEvent) => {
            if (!root.value?.contains(event.relatedTarget as Node | null)) dragging.value = false;
          },
          onDrop: (event: DragEvent) => {
            event.preventDefault();
            dragging.value = false;
            select(event.dataTransfer?.files ?? null, true);
          },
        } },
      );
    };
  },
});
