import { computed, defineComponent, h, mergeProps, nextTick, ref, watch, watchEffect } from "vue";
import type { PropType } from "vue";
import { formatCalendarDate, getCalendarMonth, getDateViolation, getDirection, isCalendarDateSupported, isDateInRange, moveCalendarDate, UMALQURA_MAX_DATE, UMALQURA_MIN_DATE } from "@hawiyah/core";
import type { CalendarDay, CalendarSystem, HeadingLevel } from "@hawiyah/core";
import { hasText, isDisabled, normalizeHeadingLevel, setOwnValidity } from "@hawiyah/core/internal";
import { Button, decorate } from "./forms.js";
import { Dialog, Tooltip } from "./interactive.js";
import { appearanceProps, decorationProps, headingTag, joinIds, needText, optionalText, rootLabel, useField, useFormReset, useValue } from "./shared.js";
import { showHeldText, useFailedSubmission } from "./shared.js";

function dateMessage(message: string) {
  return message.split(/([0-9٠-٩]{4}-[0-9٠-٩]{2}-[0-9٠-٩]{2})/u).map(part =>
    /^[0-9٠-٩]{4}-[0-9٠-٩]{2}-[0-9٠-٩]{2}$/u.test(part) ? h("bdi", { dir: "ltr" }, part) : part);
}

const calendarProps = {
  modelValue: String,
  defaultValue: { type: String, default: "" },
  min: String,
  max: String,
  locale: { type: String, required: true },
  calendar: { type: String as PropType<CalendarSystem>, default: "gregory" },
  weekStartsOn: { type: Number, default: 0 },
  disabled: Boolean,
  readonly: Boolean,
  label: String,
  previousLabel: { type: String, required: true },
  nextLabel: { type: String, required: true },
  unsupportedMessage: String,
  rangeLabel: String,
  getDayLabel: Function as PropType<(value: string) => string>,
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
      !isCalendarDateSupported(value, props.calendar) ||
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
        locale: props.locale,
        calendar: props.calendar,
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
      const first = firstMonth(props.defaultValue) ?? (hasText(props.locale) ? getCalendarMonth({ min: props.min, max: props.max, locale: props.locale, calendar: props.calendar }).days.find((day) => !day.outside)!.value : undefined);
      const moved = first && hasText(props.locale) && !inShownMonth(first);
      restored = props.defaultValue;
      model.set(props.defaultValue);
      if (props.month === undefined) { if (moved) month.set(first); else month.sync(first); }
      focused.value = undefined;
    });
    expose({
      focus: () => {
        if (hasText(props.locale) && focusValue.value) buttons.get(focusValue.value)?.focus();
      },
    });
    function move(
      value: string,
      amount: number,
      unit: "day" | "month" | "year",
    ) {
      try {
        return moveCalendarDate(value, amount, unit, props.calendar);
      } catch (error) {
        if (error instanceof RangeError) return undefined;
        throw error;
      }
    }
    function dateLabel(day: CalendarDay) {
      if (props.getDayLabel) return optionalText(props.getDayLabel(day.value));
      return isCalendarDateSupported(day.value, props.calendar)
        ? formatCalendarDate(day.value, {
            locale: props.locale,
            calendar: props.calendar,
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
      if (!needText("Calendar", "locale", props.locale)) return h("div", mergeProps(root, { class: "hw-calendar" }), [h("input", { ref: hidden, type: "hidden", name, form, value: submitted(), disabled: props.disabled })]);
      const unsupportedText = props.calendar === "islamic-umalqura" ? needText("Calendar", "unsupportedMessage", props.unsupportedMessage, "calendar is 'islamic-umalqura'") : undefined;
      const previousAllowed = page.value.hasPrevious;
      const nextAllowed = page.value.hasNext;
      return h("div", mergeProps(root, { class: "hw-calendar" }), [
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
              "aria-label": needText("Calendar", "previousLabel", props.previousLabel),
              class: "hw-calendar-prev",
              disabled: props.disabled || !previousAllowed,
              onClick: () => turn("previous"),
            },
            () => optionalText(props.previousLabel),
          ),
          h("div", { class: "hw-calendar-heading" }, [
            h(headingTag(props.headingLevel, 3), { "aria-live": "polite", "aria-atomic": "true" }, page.value.label),
            props.calendar === "islamic-umalqura" && h(Tooltip, { class: "hw-calendar-info", content: [needText("Calendar", "rangeLabel", props.rangeLabel, "calendar is 'islamic-umalqura'"), `\u2066${UMALQURA_MIN_DATE} – ${UMALQURA_MAX_DATE}\u2069`].filter(Boolean).join(" ") }, () => h("span", { tabindex: 0, role: "img", class: "hw-calendar-info-icon hw-tooltip-trigger", "aria-label": optionalText(props.rangeLabel) }, h("span", { "aria-hidden": "true" }, "i"))),
          ]),
          h(
            Button,
            {
              variant: "ghost",
              "aria-label": needText("Calendar", "nextLabel", props.nextLabel),
              class: "hw-calendar-next",
              disabled: props.disabled || !nextAllowed,
              onClick: () => turn("next"),
            },
            () => optionalText(props.nextLabel),
          ),
        ]),
        h(
          "table",
          {
            class: "hw-calendar-grid",
            role: "grid",
            "aria-label": rootLabel("Calendar", props.label, attrs),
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
        h("p", { role: "status", class: "hw-sr-only" }, unsupportedText && model.value.value && !isCalendarDateSupported(model.value.value, props.calendar) ? dateMessage(unsupportedText) : undefined),
      ]);
    };
  },
});
export const DatePicker = defineComponent({
  name: "HwDatePicker",
  inheritAttrs: false,
  props: {
    ...calendarProps,
    ...decorationProps,
    ...appearanceProps,
    calendar: { type: String as PropType<CalendarSystem>, default: undefined },
    defaultCalendar: { type: String as PropType<CalendarSystem>, default: "gregory" },
    /** False hides the calendar switch; its three texts are then not required. */
    calendarSwitchable: { type: Boolean, default: true },
    label: String,
    unsupportedMessage: { type: String, required: true },
    rangeLabel: { type: String, required: true },
    calendarSystemLabel: String,
    gregorianLabel: String,
    hijriLabel: String,
    calendarLabel: { type: String, required: true },
    openLabel: { type: String, required: true },
    closeLabel: { type: String, required: true },
    invalidMessage: { type: String, required: true },
    unavailableMessage: String,
    placeholder: String,
    /** Level of the dialog title, 1 to 6; the month heading is one level below it. */
    headingLevel: { type: Number as PropType<HeadingLevel>, default: 2 },
  },
  emits: {
    "update:modelValue": (_value: string) => true,
    "update:calendar": (_value: CalendarSystem) => true,
  },
  setup(props, { attrs, emit, expose }) {
    const field = useField(props, attrs);
    const element = ref<HTMLInputElement>();
    const calendar = ref<{ focus: () => void }>();
    const open = ref(false);
    const calendarSystem = useValue(
      () => props.calendar,
      props.defaultCalendar,
      (v) => emit("update:calendar", v),
    );
    const model = useValue(
      () => props.modelValue,
      props.defaultValue,
      (v) => emit("update:modelValue", v),
    );
    const draft = ref(model.value.value);
    const editing = ref(false);
    watch(() => model.value.value, value => { draft.value = value; });
    const blocked = () => props.disabled || props.readonly || !element.value || isDisabled(element.value);
    const commit = (value: string) => {
      const canonical = !value || isDateInRange(value);
      draft.value = canonical && props.modelValue !== undefined ? props.modelValue : value;
      if (canonical) model.set(value);
    };
    // Each opening starts from the selected day, else from today: the calendar is remounted, so the focus memory and the month of the last opening are dropped.
    const opening = ref(0);
    const show = () => { if (!blocked()) { opening.value++; open.value = true; void nextTick(() => calendar.value?.focus()); } };
    watch(() => props.disabled || props.readonly, disabled => { if (disabled) open.value = false; });
    const minimum = computed(() =>
      calendarSystem.value.value === "islamic-umalqura" &&
      (!props.min || props.min < UMALQURA_MIN_DATE)
        ? UMALQURA_MIN_DATE
        : props.min,
    );
    const maximum = computed(() =>
      calendarSystem.value.value === "islamic-umalqura" &&
      (!props.max || props.max > UMALQURA_MAX_DATE)
        ? UMALQURA_MAX_DATE
        : props.max,
    );
    const formattedDate = computed(() => {
      const value = model.value.value;
      return value && hasText(props.locale) && isCalendarDateSupported(value, calendarSystem.value.value)
        ? formatCalendarDate(value, { locale: props.locale, calendar: calendarSystem.value.value, dateStyle: "full" })
        : "";
    });
    // One violation order in the four adapters (core getDateViolation).
    const validationProblem = computed((): "invalidMessage" | "unsupportedMessage" | "unavailableMessage" | "" => {
      const violation = getDateViolation(draft.value, { min: props.min, max: props.max, calendar: calendarSystem.value.value, isDateDisabled: props.isDateDisabled });
      return violation ? `${violation}Message` : "";
    });
    // The application supplies every message. A missing one still blocks submission (a single-space custom validity).
    const validationText = computed(() => validationProblem.value ? needText("DatePicker", validationProblem.value, props[validationProblem.value], validationProblem.value === "unavailableMessage" ? "isDateDisabled is given" : undefined) : undefined);
    const validationMessage = computed(() => validationProblem.value ? validationText.value ?? " " : "");
    watchEffect(() => setOwnValidity(element.value, validationMessage.value));
    useFailedSubmission(element, field.failed);
    const shown = computed(() => !editing.value && draft.value && !validationMessage.value && hasText(props.locale) && isCalendarDateSupported(draft.value, calendarSystem.value.value) ? formatCalendarDate(draft.value, { locale: props.locale, calendar: calendarSystem.value.value, dateStyle: "medium" }) : draft.value);
    const heldText = showHeldText(element, () => shown.value);
    useFormReset(element, () => {
      model.set(props.defaultValue);
      draft.value = props.modelValue ?? props.defaultValue;
      editing.value = false;
      open.value = false;
    }, () => { if (element.value) element.value.value = shown.value; });
    expose({ element, focus: () => element.value?.focus() });
    return () => (needText("DatePicker", "locale", props.locale),
      props.isDateDisabled && needText("DatePicker", "unavailableMessage", props.unavailableMessage, "isDateDisabled is given"),
      decorate(
        {...props, label: optionalText(attrs['aria-label']) || optionalText(attrs['aria-labelledby']) || (!props.label && field.controlAttrs.value['aria-labelledby']) ? optionalText(props.label) : needText("DatePicker", "label", props.label)},
        field.id.value,
        h("div", { class: "hw-date-picker" }, [
          h("div", { class: "hw-date-picker-control" }, [
            h(
              "input",
              mergeProps(attrs, field.controlAttrs.value, {
                ref: element,
                type: "text",
                name: undefined,
                placeholder: optionalText(props.placeholder),
                "aria-haspopup": "dialog",
                "aria-controls": `${field.id.value}-dialog`,
                class: "hw-input",
                "data-size": props.size,
                "data-variant": props.variant,
                value: shown.value,
                min: minimum.value,
                max: maximum.value,
                disabled: props.disabled,
                readonly: props.readonly,
                "aria-invalid": validationMessage.value
                  ? true
                  : field.controlAttrs.value["aria-invalid"],
                "aria-describedby": joinIds(
                  attrs["aria-describedby"],
                  formattedDate.value && `${field.id.value}-formatted`,
                  field.controlAttrs.value["aria-describedby"],
                  !props.error && validationText.value && `${field.id.value}-error`,
                ),
                onKeydown: (event: KeyboardEvent) => {
                  if (!event.defaultPrevented && !event.isComposing && !event.ctrlKey && !event.metaKey && !event.shiftKey && event.key === "ArrowDown" && !blocked()) { event.preventDefault(); show(); }
                },
                onFocus: (event: FocusEvent) => { if (!blocked()) { (event.target as HTMLInputElement).value = draft.value; (event.target as HTMLInputElement).select(); editing.value = true; } },
                onBlur: () => { editing.value = false; },
                onCompositionend: heldText.onCompositionend,
                onInput: (event: Event) => {
                  if (!blocked()) commit((event.target as HTMLInputElement).value);
                  heldText.onInput(event);
                },
              }),
            ),
            h(
              Button,
              {
                variant: "ghost",
                class: "hw-date-picker-trigger",
                disabled: props.disabled || props.readonly,
                "aria-label": needText("DatePicker", "openLabel", props.openLabel),
                "aria-expanded": open.value,
                "aria-haspopup": "dialog",
                "aria-controls": `${field.id.value}-dialog`,
                onClick: show,
              },
              () => h("span", { class: "hw-date-picker-icon", "aria-hidden": "true" }),
            ),
          ]),
          h("input", { type: "hidden", name: attrs.name, form: attrs.form, disabled: props.disabled, value: isDateInRange(model.value.value) ? model.value.value : "" }),
          h("output", {
            id: `${field.id.value}-formatted`,
            for: field.id.value,
            class: "hw-sr-only hw-date-picker-value",
            "aria-live": "polite",
            "aria-atomic": "true",
            hidden: !formattedDate.value,
          }, formattedDate.value),
          h(
            Dialog,
            {
              id: `${field.id.value}-dialog`,
              open: open.value,
              "onUpdate:open": (value: boolean) => {
                open.value = value;
              },
              title: needText("DatePicker", "calendarLabel", props.calendarLabel) as string,
              closeLabel: needText("DatePicker", "closeLabel", props.closeLabel) as string,
              headingLevel: props.headingLevel,
            },
            () => [
              props.calendarSwitchable && h("div", { class: "hw-calendar-options" }, [h("div", { class: "hw-calendar-system hw-calendar-switch", role: "radiogroup", "aria-label": needText("DatePicker", "calendarSystemLabel", props.calendarSystemLabel, "calendarSwitchable is true"), "data-calendar": calendarSystem.value.value },
                (["gregory", "islamic-umalqura"] as const).map(system => h("label", { key: system }, [
                  h("input", { type: "radio", name: `${field.id.value}-calendar-system`, form: "", value: system, checked: calendarSystem.value.value === system, disabled: props.disabled || props.readonly, onChange: async (event: Event) => { const group = (event.target as HTMLInputElement).closest('.hw-calendar-switch'); calendarSystem.set(system); await nextTick(); group?.querySelectorAll<HTMLInputElement>('input[type=radio]').forEach(radio => { radio.checked = radio.value === calendarSystem.value.value; }); } }),
                  h("span", {}, system === "gregory" ? needText("DatePicker", "gregorianLabel", props.gregorianLabel, "calendarSwitchable is true") : needText("DatePicker", "hijriLabel", props.hijriLabel, "calendarSwitchable is true")),
                ]))),

              ]),
              h(Calendar, {
                ...(Object.fromEntries(Object.keys(calendarProps).map(key => [key, props[key as keyof typeof calendarProps]])) as { locale: string; label: string; previousLabel: string; nextLabel: string }),
                calendar: calendarSystem.value.value,
                headingLevel: normalizeHeadingLevel(props.headingLevel, 2, 1),
                key: opening.value,
                label: props.calendarLabel as string,
                // Not a control of the surrounding form: only the picker resets it.
                form: "",
                ref: calendar,
                modelValue: model.value.value,
                "onUpdate:modelValue": (value: string) => {
                  if (!blocked()) { commit(value); open.value = false; }
                },
              }),
            ],
          ),
        ]),
        undefined,
        field.id.value,
        props.error || !validationText.value ? '' : dateMessage(validationText.value),
      ));
  },
});
