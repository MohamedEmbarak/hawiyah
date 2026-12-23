import { computed, defineComponent, h, mergeProps, nextTick, ref, watch } from "vue";
import type { PropType } from "vue";
import { formatCalendarDate, getCalendarMonth, getDirection, isCalendarDateSupported, isDateInRange, moveCalendarDate, UMALQURA_MAX_DATE, UMALQURA_MIN_DATE } from "@hawiyah/core";
import type { CalendarDay, CalendarSystem, HeadingLevel } from "@hawiyah/core";
import { Button } from "./button.js";
import { Tooltip } from "./tooltip.js";
import { calendarOwner, controlHandle, headingTag, needText, optionalText, ownText, rootLabel, sharedText, useFormReset, useSettings, useTextOwner, useValue } from "./shared.js";

export function dateMessage(message: string) {
  return message.split(/([0-9٠-٩]{4}-[0-9٠-٩]{2}-[0-9٠-٩]{2})/u).map(part =>
    /^[0-9٠-٩]{4}-[0-9٠-٩]{2}-[0-9٠-٩]{2}$/u.test(part) ? h("bdi", { dir: "ltr" }, part) : part);
}

export const calendarProps = {
  modelValue: String,
  defaultValue: { type: String, default: "" },
  min: String,
  max: String,
  locale: String,
  /** Without it the calendar of the provider, else the Gregorian. */
  calendar: String as PropType<CalendarSystem>,
  weekStartsOn: { type: Number, default: 0 },
  disabled: Boolean,
  readonly: Boolean,
  label: String,
  previousLabel: String,
  nextLabel: String,
  unsupportedMessage: String,
  rangeLabel: String,
  getDayLabel: [String, Function] as PropType<string | ((value: string) => string)>,
  isDateDisabled: Function as PropType<(value: string) => boolean>,
  /** Level of the month heading, 1 to 6. */
  headingLevel: { type: Number as PropType<HeadingLevel>, default: 3 },
} as const;
export const Calendar = defineComponent({
  name: "HwCalendar",
  inheritAttrs: false,
  props: {
    ...calendarProps,
    /** An ISO date in the shown month. */
    month: String,
    defaultMonth: String,
  },
  emits: {
    "update:modelValue": (_value: string) => true,
    "update:month": (_value: string) => true,
  },
  setup(props, { attrs, emit, expose }) {
    const owner = useTextOwner(calendarOwner, "Calendar"), settings = useSettings();
    const locale = computed(() => sharedText(owner, "locale", props.locale, settings));
    const system = computed(() => sharedText(owner, "calendar", props.calendar, settings) ?? "gregory");
    const model = useValue(
      () => props.modelValue,
      props.defaultValue,
      (v) => emit("update:modelValue", v),
    );
    const valid = (value: string | undefined) =>
      value && isDateInRange(value) ? value : undefined;
    // The month follows only a value inside min and max.
    const shown = (value: string | undefined) =>
      value && isDateInRange(value, props.min, props.max) ? value : undefined;
    const firstMonth = (value: string) => props.defaultMonth ?? shown(value);
    const month = useValue<string | undefined>(
      () => props.month,
      firstMonth(model.value.value),
      (v) => { if (v) emit("update:month", v); },
    );
    const focused = ref<string>();
    const buttons = new Map<string, HTMLButtonElement>();
    const hidden = ref<HTMLInputElement>();
    const blocked = (value: string) =>
      !isCalendarDateSupported(value, system.value) ||
      !isDateInRange(value, props.min, props.max) ||
      Boolean(props.isDateDisabled?.(value));
    // A form never submits a date that the calendar would not let the reader choose.
    const submitted = () => model.value.value && !blocked(model.value.value) ? model.value.value : "";
    const pageOf = (date: string | undefined) =>
      getCalendarMonth({
        month: valid(date),
        value: valid(model.value.value),
        min: props.min,
        max: props.max,
        locale: locale.value!,
        calendar: system.value,
        weekStartsOn: props.weekStartsOn,
        fixedWeeks: true,
      });
    const page = computed(() => pageOf(month.value.value));
    // From the month asked for last: two presses in one task move two months, also when the month is bound.
    const turn = (way: "previous" | "next") => {
      const from = pageOf(month.asked());
      if (way === "next" ? from.hasNext : from.hasPrevious) month.set(from[way]);
    };
    const focusValue = computed(
      () =>
        page.value.days.find(
          (day) => day.value === focused.value && !blocked(day.value),
        )?.value ??
        page.value.days.find((day) => day.selected && !blocked(day.value))
          ?.value ??
        page.value.days.find((day) => day.today && !blocked(day.value))
          ?.value ??
        page.value.days.find((day) => !day.outside && !blocked(day.value))
          ?.value ??
        page.value.days.find((day) => !blocked(day.value))?.value,
    );
    const inShownMonth = (value: string) =>
      page.value.days.some((day) => day.value === value && !day.outside);
    function focusDate(value: string) {
      if (props.min && value < props.min) value = props.min;
      if (props.max && value > props.max) value = props.max;
      if (blocked(value)) return;
      focused.value = value;
      if (!inShownMonth(value)) month.set(value);
      void nextTick(() => buttons.get(value)?.focus());
    }
    let restored: string | undefined;
    watch(
      () => props.modelValue,
      (value) => {
        // A new value is the new tab stop. An uncontrolled month follows it and reports nothing,
        // unless a bound value only takes back the default that a reset restored.
        focused.value = valid(value);
        if (shown(value) && value !== restored) month.sync(value);
        restored = undefined;
      },
    );
    useFormReset(hidden, () => {
      // The first month again, without one the month of today; compared before the value changes.
      const first = firstMonth(props.defaultValue) ?? (locale.value ? getCalendarMonth({ min: props.min, max: props.max, locale: locale.value, calendar: system.value }).days.find((day) => !day.outside)!.value : undefined);
      const moved = first && locale.value && !inShownMonth(first);
      restored = props.defaultValue;
      model.set(props.defaultValue);
      if (props.month === undefined) { if (moved) month.set(first); else month.sync(first); }
      focused.value = undefined;
    });
    const root = ref<HTMLElement>();
    expose(controlHandle(root, () => locale.value && !props.disabled && focusValue.value ? buttons.get(focusValue.value) : undefined));
    function move(
      value: string,
      amount: number,
      unit: "day" | "month" | "year",
    ) {
      try {
        return moveCalendarDate(value, amount, unit, system.value);
      } catch (error) {
        if (error instanceof RangeError) return undefined;
        throw error;
      }
    }
    function dateLabel(day: CalendarDay) {
      const get = ownText(owner, "getDayLabel", props.getDayLabel);
      if (get) return optionalText(get(day.value));
      return isCalendarDateSupported(day.value, system.value)
        ? formatCalendarDate(day.value, {
            locale: locale.value!,
            calendar: system.value,
            dateStyle: "full",
          })
        : day.value;
    }
    function keyboard(event: KeyboardEvent, value: string, index: number) {
      if (props.disabled) return;
      let amount = 0;
      let unit: "day" | "month" | "year" = "day";
      switch (event.key) {
        case "ArrowRight":
          amount =
            getDirection(event.currentTarget as Element) === "rtl" ? -1 : 1;
          break;
        case "ArrowLeft":
          amount =
            getDirection(event.currentTarget as Element) === "rtl" ? 1 : -1;
          break;
        case "ArrowDown":
          amount = 7;
          break;
        case "ArrowUp":
          amount = -7;
          break;
        case "Home":
          amount = -(index % 7);
          break;
        case "End":
          amount = 6 - (index % 7);
          break;
        case "PageUp":
          amount = -1;
          unit = event.shiftKey ? "year" : "month";
          break;
        case "PageDown":
          amount = 1;
          unit = event.shiftKey ? "year" : "month";
          break;
        default:
          return;
      }
      event.preventDefault();
      let candidate = move(value, amount, unit);
      if (!candidate) return;
      if (props.min && candidate < props.min) candidate = props.min;
      if (props.max && candidate > props.max) candidate = props.max;
      for (let attempt = 0; attempt < 366 && blocked(candidate); attempt++) {
        const next = move(candidate, amount < 0 ? -1 : 1, "day");
        if (!next || !isDateInRange(next, props.min, props.max)) return;
        candidate = next;
      }
      focusDate(candidate);
    }
    return () => {
      const { name, form, ...root } = attrs;
      // No built-in locale: without the application's locale nothing that Intl would produce is rendered (no toolbar, weekdays or grid).
      if (!needText(owner, "locale", props.locale)) return h("div", mergeProps(root, { ref: root, class: "hw-calendar" }), [h("input", { ref: hidden, type: "hidden", name, form, value: submitted(), disabled: props.disabled })]);
      const hijri = system.value === "islamic-umalqura";
      const unsupportedText = hijri ? needText(owner, "unsupportedMessage", props.unsupportedMessage, "calendar is 'islamic-umalqura'") : undefined;
      const rangeText = hijri ? needText(owner, "rangeLabel", props.rangeLabel, "calendar is 'islamic-umalqura'") : undefined;
      const previousText = needText(owner, "previousLabel", props.previousLabel), nextText = needText(owner, "nextLabel", props.nextLabel);
      const previousAllowed = page.value.hasPrevious;
      const nextAllowed = page.value.hasNext;
      return h("div", mergeProps(root, { ref: root, class: "hw-calendar" }), [
        h("input", {
          ref: hidden,
          type: "hidden",
          name,
          form,
          value: submitted(),
          disabled: props.disabled,
        }),
        h("div", { class: "hw-calendar-toolbar" }, [
          h(
            Button,
            {
              variant: "ghost",
              "aria-label": previousText,
              class: "hw-calendar-prev",
              disabled: props.disabled || !previousAllowed,
              onClick: () => turn("previous"),
            },
            () => previousText,
          ),
          h("div", { class: "hw-calendar-heading" }, [
            h(headingTag(props.headingLevel, 3), { "aria-live": "polite", "aria-atomic": "true" }, page.value.label),
            hijri && h(Tooltip, { class: "hw-calendar-info", content: [rangeText, `\u2066${UMALQURA_MIN_DATE} – ${UMALQURA_MAX_DATE}\u2069`].filter(Boolean).join(" ") }, () => h("span", { tabindex: 0, role: "img", class: "hw-calendar-info-icon hw-tooltip-trigger", "aria-label": rangeText }, h("span", { "aria-hidden": "true" }, "i"))),
          ]),
          h(
            Button,
            {
              variant: "ghost",
              "aria-label": nextText,
              class: "hw-calendar-next",
              disabled: props.disabled || !nextAllowed,
              onClick: () => turn("next"),
            },
            () => nextText,
          ),
        ]),
        h(
          "table",
          {
            class: "hw-calendar-grid",
            role: "grid",
            "aria-label": rootLabel(owner, props.label, attrs, owner === "Calendar" ? "label" : "calendarLabel"),
            "aria-readonly": props.readonly || undefined,
          },
          [
            h(
              "thead",
              {},
              h(
                "tr",
                {},
                page.value.weekdays.map((day, index) =>
                  h("th", { key: index, scope: "col" }, day),
                ),
              ),
            ),
            h(
              "tbody",
              {},
              Array.from({ length: 6 }, (_, week) =>
                h(
                  "tr",
                  // Keep overlapping weeks keyed by date when the visible month changes.
                  // A positional row key can mount then remove the same date ref.
                  { key: page.value.days[week * 7]?.value ?? week },
                  page.value.days
                    .slice(week * 7, week * 7 + 7)
                    .map((day, dayIndex) =>
                      h(
                        "td",
                        {
                          key: day.value,
                          role: "gridcell",
                          "aria-selected": day.selected,
                        },
                        h(
                          "button",
                          {
                            ref: (element: unknown) => {
                              if (element)
                                buttons.set(
                                  day.value,
                                  element as HTMLButtonElement,
                                );
                              else buttons.delete(day.value);
                            },
                            type: "button",
                            class: "hw-calendar-day",
                            "data-outside": day.outside ? "true" : undefined,
                            "data-selected": day.selected ? "true" : undefined,
                            "aria-current": day.today ? "date" : undefined,
                            "aria-label": dateLabel(day),
                            disabled:
                              props.disabled ||
                              day.disabled ||
                              blocked(day.value),
                            tabindex: focusValue.value === day.value ? 0 : -1,
                            onFocus: () => {
                              focused.value = day.value;
                              // Another calendar shows the month of this day, so that it keeps the focus.
                              if (!day.outside) month.sync(day.value);
                            },
                            onKeydown: (event: KeyboardEvent) =>
                              keyboard(event, day.value, week * 7 + dayIndex),
                            onClick: () => {
                              if (
                                !props.disabled &&
                                !props.readonly &&
                                !blocked(day.value)
                              ) {
                                model.set(day.value);
                                focused.value = day.value;
                                if (day.outside) month.set(day.value);
                              }
                            },
                          },
                          day.label,
                        ),
                      ),
                    ),
                ),
              ),
            ),
          ],
        ),
        // One status element from the first render, so a later message is announced and a month change repeats nothing.
        h("p", { role: "status", class: "hw-sr-only" }, unsupportedText && model.value.value && !isCalendarDateSupported(model.value.value, system.value) ? dateMessage(unsupportedText) : undefined),
      ]);
    };
  },
});
