import { defineComponent, h, onBeforeUnmount, onMounted, ref } from "vue";
import type { PropType } from "vue";
import { getDateRangeViolation } from "@hawiyah/core";
import type { DateRange } from "@hawiyah/core";
import { observeRangeChoice, selectRangeDate } from "@hawiyah/core/internal";
import { calendarMonthProps, calendarViewProps, useCalendar } from "./calendar.js";
import type { CalendarSlots } from "./calendar.js";
import { calendarOwner, needText, optionalText, useTextOwner, useValue } from "./shared.js";

const textOf = ([start, end]: DateRange) => `${start}/${end}`;
const anchorOf = ([start, end]: DateRange) => start || end;
/** A calendar in which the reader chooses the first and the last day of a range. */
export const RangeCalendar = defineComponent({
  name: "HwRangeCalendar",
  inheritAttrs: false,
  props: {
    ...calendarViewProps,
    ...calendarMonthProps,
    /** The first and the last day as Gregorian ISO dates; ['', ''] while nothing is chosen. */
    modelValue: Array as unknown as PropType<DateRange>,
    defaultValue: { type: Array as unknown as PropType<DateRange>, default: () => ["", ""] },
    /** Names under which a form submits the two dates, and the id of a form that is not around the calendar. */
    startName: String,
    endName: String,
    form: String,
    /** Said after the first day, for example the request to choose the last one. */
    startMessage: String,
    /** Said once after the reader chose a range. */
    getSelectedMessage: Function as PropType<(range: DateRange) => string>,
    /** One month, or two side by side (default 2). */
    visibleMonths: { type: Number as PropType<1 | 2>, default: 2 },
    /** The shortest and the longest range in days. Both ends count, so 1 is one day. */
    minDays: Number,
    maxDays: Number,
    /** A range may go across days that cannot be chosen. */
    allowUnavailable: Boolean,
    /** Refuses a day; `start` is the first day while the last one is asked for. */
    isDateDisabled: Function as PropType<(value: string, start?: string) => boolean>,
    /** The reason for one day. It is used instead of `unavailableMessage` when it returns a text. */
    getUnavailableMessage: Function as PropType<(value: string, start?: string) => string>,
  },
  emits: {
    "update:modelValue": (_value: [string, string]) => true,
    "update:month": (_value: string) => true,
  },
  slots: Object as CalendarSlots,
  setup(props, { attrs, slots, emit, expose }) {
    const owner = useTextOwner(calendarOwner, "RangeCalendar"), field = ref<HTMLInputElement>();
    const model = useValue<DateRange>(() => props.modelValue, props.defaultValue, ([start, end]) => emit("update:modelValue", [start, end]));
    const pending = ref<string>(), reached = ref<string>();
    const drop = () => { pending.value = undefined; reached.value = undefined; };
    const { render, rules, root, handle } = useCalendar(owner, props, { attrs, slots }, (value) => emit("update:month", value), {
      chosen: () => textOf(model.value.value),
      anchor: () => anchorOf(model.value.value),
      range: () => ({ value: model.value.value, pending: pending.value }),
      reached: () => reached.value,
      limits: () => ({ minDays: props.minDays, maxDays: props.maxDays, allowUnavailable: props.allowUnavailable }),
      choose: (date) => {
        const next = selectRangeDate({ value: model.value.value, pending: pending.value }, date);
        if (next.complete && getDateRangeViolation(next.value, rules()) !== "") return false;
        pending.value = next.pending; reached.value = undefined;
        if (!next.complete) return undefined;
        model.set(next.value); return textOf(next.value);
      },
      chosenMessage: () => model.value.value[0] ? optionalText(props.getSelectedMessage?.(model.value.value)) : undefined,
      prompt: () => { const text = needText(owner, "startMessage", props.startMessage); return pending.value ? text : undefined; },
      reset: owner === "RangeCalendar" ? () => { drop(); model.set(props.defaultValue); return { chosen: textOf(props.defaultValue), anchor: anchorOf(props.defaultValue) }; } : undefined,
      field,
    });
    let observer: { destroy(): void } | undefined;
    onMounted(() => { observer = root.value && observeRangeChoice(root.value, { active: () => pending.value !== undefined, reach: (date) => { reached.value = date; }, drop }); });
    onBeforeUnmount(() => observer?.destroy());
    expose(handle);
    return () => {
      // A form never submits a range that the calendar would not let the reader choose.
      const dates = getDateRangeViolation(model.value.value, rules()) === "" ? model.value.value : ["", ""];
      return render([props.startName, props.endName].map((name, index) => name !== undefined && h("input", { key: index, ref: index === 0 || props.startName === undefined ? field : undefined, type: "hidden", name, form: props.form, value: dates[index], disabled: props.disabled })));
    };
  },
});
