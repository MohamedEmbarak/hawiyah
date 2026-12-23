import { defineComponent, h, mergeProps, ref } from "vue";
import type { PropType, SlotsType } from "vue";
import { evaluateFileSelection } from "@hawiyah/core";
import { isDisabled, isFileDrag } from "@hawiyah/core/internal";
import { controlHandle, decorationProps, joinIds, needText, optionalText, ownText, requiredMarker, textOf, useFailedSubmission, useField, useFormReset } from "./shared.js";
import type { PlainSlot } from "./shared.js";

export const FileDropzone = defineComponent({
  name: "HwFileDropzone",
  inheritAttrs: false,
  props: {
    ...decorationProps,
    disabled: Boolean,
    readonly: Boolean,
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
    const field = useField(props, attrs);
    const element = ref<HTMLInputElement>();
    useFailedSubmission(element, field.failed);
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
    const unavailable = () => props.disabled || props.readonly || !element.value || isDisabled(element.value);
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
      const id = field.id.value;
      const dropLabel = needText("FileDropzone", "dropLabel", props.dropLabel), selectedMessage = ownText("FileDropzone", "getSelectedMessage", props.getSelectedMessage);
      const restricted = Boolean(props.accept) || props.maxSize != null;
      if (restricted) needText("FileDropzone", "getRejectedMessage", props.getRejectedMessage, "accept or maxSize is set");
      const message = props.error || !rejected.value.length ? undefined
        : textOf("FileDropzone", "getRejectedMessage", props.getRejectedMessage, [rejected.value], restricted ? "accept or maxSize is set" : "a selection was rejected");
      const errorText = props.error || message;
      const own = new Set([`${id}-hint`, `${id}-error`]);
      const inherited = String(field.controlAttrs.value["aria-describedby"] ?? "").split(/\s+/).filter(part => part && !own.has(part));
      const required = field.controlAttrs.value.required;
      return h(
        "div",
        {
          ref: root,
          class: "hw-field hw-file-dropzone",
          "data-state": dragging.value ? "dragging" : rejected.value.length ? "error" : undefined,
          "data-hw-readonly": props.readonly ? "true" : undefined,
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
        },
        [
          // The instruction describes the input; the field label (label, a parent Field or ARIA attributes) names it.
          !field.controlAttrs.value["aria-labelledby"] && !optionalText(attrs["aria-label"]) && needText("FileDropzone", "label", props.label) && null,
          props.label && h("label", { class: "hw-label", id: `${id}-label`, for: id }, [props.label, required && requiredMarker()]),
          dropLabel && h("p", { id: `${id}-instruction`, class: "hw-file-dropzone-instruction" }, dropLabel),
          h(
            "input",
            mergeProps(attrs, field.controlAttrs.value, {
              ref: element,
              class: "hw-input",
              type: "file",
              "aria-describedby": joinIds(...inherited, dropLabel && `${id}-instruction`, props.hint && `${id}-hint`, errorText && `${id}-error`),
              "aria-invalid": props.error || rejected.value.length ? true : field.controlAttrs.value["aria-invalid"],
              accept: props.accept,
              multiple: props.multiple,
              disabled: props.disabled,
              "aria-disabled": props.readonly ? "true" : attrs["aria-disabled"],
              onClick: (event: MouseEvent) => {
                if (props.readonly) event.preventDefault();
              },
              onKeydown: (event: KeyboardEvent) => {
                if (props.readonly && (event.key === " " || event.key === "Enter")) event.preventDefault();
              },
              onChange: (event: Event) =>
                select((event.target as HTMLInputElement).files),
            }),
          ),
          selectedMessage && h("p", { role: "status" }, selection.value.length ? optionalText(selectedMessage(selection.value)) : undefined),
          slots.default?.(),
          props.hint && h("p", { class: "hw-hint", id: `${id}-hint` }, props.hint),
          errorText && h("p", { class: "hw-error", id: `${id}-error`, role: message ? "alert" : undefined }, errorText),
        ],
      );
    };
  },
});
