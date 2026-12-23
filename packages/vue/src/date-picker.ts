import { computed, defineComponent, h, mergeProps, nextTick, provide, ref, watch, watchEffect } from "vue";
import type { PropType } from "vue";
import { formatCalendarDate, getDateViolation, isCalendarDateSupported, isDateInRange, UMALQURA_MAX_DATE, UMALQURA_MIN_DATE } from "@hawiyah/core";
import type { CalendarSystem, HeadingLevel } from "@hawiyah/core";
import { fillText, getRefusalRule, hasText, isDisabled, normalizeHeadingLevel, setOwnValidity } from "@hawiyah/core/internal";
import { Button } from "./button.js";
import { decorate } from "./field.js";
import { Dialog } from "./dialog.js";
import { appearanceProps, calendarOwner, decorationProps, dialogOwner, joinIds, needText, optionalText, sharedText, useField, useFormReset, useSettings, useValue, showHeldText, useFailedSubmission } from "./shared.js";
import { calendarProps, Calendar, dateMessage } from "./calendar.js";
import type { CalendarSlots } from "./calendar.js";

export const DatePicker = defineComponent({
  name: "HwDatePicker",
  inheritAttrs: false,
  props: {
    ...calendarProps,
    ...decorationProps,
    ...appearanceProps,
    /** The first calendar; without it the one of the provider, else the Gregorian. */
    defaultCalendar: String as PropType<CalendarSystem>,
    /** False hides the calendar switch; its three texts are then not required. */
    calendarSwitchable: { type: Boolean, default: true },
    label: String,
    calendarSystemLabel: String,
    gregorianLabel: String,
    hijriLabel: String,
    calendarLabel: String,
    openLabel: String,
    closeLabel: String,
    invalidMessage: { type: String, required: true },
    placeholder: String,
    /** Level of the dialog title, 1 to 6; the month heading is one level below it. */
    headingLevel: { type: Number as PropType<HeadingLevel>, default: 2 },
  },
  emits: {
    "update:modelValue": (_value: string) => true,
    "update:calendar": (_value: CalendarSystem) => true,
  },
  slots: Object as CalendarSlots,
  setup(props, { attrs, slots, emit, expose }) {
    provide(dialogOwner, "DatePicker");
    provide(calendarOwner, "DatePicker");
    const settings = useSettings();
    const locale = computed(() => sharedText("DatePicker", "locale", props.locale, settings));
    const field = useField(props, attrs);
    const element = ref<HTMLInputElement>();
    const calendar = ref<{ focus: () => void }>();
    const open = ref(false);
    const chosenCalendar = useValue<CalendarSystem | undefined>(
      () => props.calendar,
      props.defaultCalendar,
      (v) => { if (v) emit("update:calendar", v); },
    );
    // Without a calendar of its own the field follows the provider, until the reader chooses one.
    const calendarSystem = computed(() => sharedText("DatePicker", "calendar", chosenCalendar.value.value, settings) ?? "gregory");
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
      calendarSystem.value === "islamic-umalqura" &&
      (!props.min || props.min < UMALQURA_MIN_DATE)
        ? UMALQURA_MIN_DATE
        : props.min,
    );
    const maximum = computed(() =>
      calendarSystem.value === "islamic-umalqura" &&
      (!props.max || props.max > UMALQURA_MAX_DATE)
        ? UMALQURA_MAX_DATE
        : props.max,
    );
    const formattedDate = computed(() => {
      const value = model.value.value;
      return value && locale.value && isCalendarDateSupported(value, calendarSystem.value)
        ? formatCalendarDate(value, { locale: locale.value, calendar: calendarSystem.value, dateStyle: "full" })
        : "";
    });
    const refusal = () => ({ isDateDisabled: props.isDateDisabled, disabledDates: props.disabledDates, disabledWeekdays: props.disabledWeekdays });
    // One violation order in the four adapters (core getDateViolation). Whether a typed date is free is known when the application has looked it up.
    const validationProblem = computed((): "invalidMessage" | "unsupportedMessage" | "unavailableMessage" | "" => {
      const violation = getDateViolation(draft.value, { min: props.min, max: props.max, calendar: calendarSystem.value, ...(props.loading ? {} : refusal()) });
      return violation ? `${violation}Message` : "";
    });
    // The application supplies every message. A missing one still blocks submission (a single-space custom validity).
    const validationText = computed(() => {
      const problem = validationProblem.value, reason = problem === "unavailableMessage" ? props.getUnavailableMessage?.(draft.value) : undefined;
      if (hasText(reason)) return reason;
      const message = problem ? needText("DatePicker", problem, props[problem], problem === "unavailableMessage" ? getRefusalRule(refusal()) : undefined, settings) : undefined;
      return message && problem === "unavailableMessage" && locale.value ? fillText("DatePicker", problem, message, { date: formatCalendarDate(draft.value, { locale: locale.value, calendar: calendarSystem.value, dateStyle: "full" }) }) : message;
    });
    const validationMessage = computed(() => validationProblem.value ? validationText.value ?? " " : "");
    watchEffect(() => setOwnValidity(element.value, validationMessage.value));
    useFailedSubmission(element, field.failed);
    const shown = computed(() => !editing.value && draft.value && !validationMessage.value && locale.value && isCalendarDateSupported(draft.value, calendarSystem.value) ? formatCalendarDate(draft.value, { locale: locale.value, calendar: calendarSystem.value, dateStyle: "medium" }) : draft.value);
    const heldText = showHeldText(element, () => shown.value);
    useFormReset(element, () => {
      model.set(props.defaultValue);
      draft.value = props.modelValue ?? props.defaultValue;
      editing.value = false;
      open.value = false;
    }, () => { if (element.value) element.value.value = shown.value; });
    expose({ element, focus: () => element.value?.focus() });
    return () => (needText("DatePicker", "locale", props.locale),
      getRefusalRule(refusal()) && needText("DatePicker", "unavailableMessage", props.unavailableMessage, getRefusalRule(refusal())),
      decorate(
        {...props, label: optionalText(attrs['aria-label']) || optionalText(attrs['aria-labelledby']) || (!props.label && field.controlAttrs.value['aria-labelledby']) ? optionalText(props.label) : needText("DatePicker", "label", props.label)},
        field.id.value,
        h("div", { class: "hw-date-picker", "data-months": props.visibleMonths === 2 ? 2 : undefined }, [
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
              title: needText("DatePicker", "calendarLabel", props.calendarLabel) ?? "",
              closeLabel: props.closeLabel,
              headingLevel: props.headingLevel,
            },
            () => [
              props.calendarSwitchable && h("div", { class: "hw-calendar-options" }, [h("div", { class: "hw-calendar-system hw-calendar-switch", role: "radiogroup", "aria-label": needText("DatePicker", "calendarSystemLabel", props.calendarSystemLabel, "calendarSwitchable is true"), "data-calendar": calendarSystem.value },
                (["gregory", "islamic-umalqura"] as const).map(system => h("label", { key: system }, [
                  h("input", { type: "radio", name: `${field.id.value}-calendar-system`, form: "", value: system, checked: calendarSystem.value === system, disabled: props.disabled || props.readonly, onChange: async (event: Event) => { const group = (event.target as HTMLInputElement).closest('.hw-calendar-switch'); chosenCalendar.set(system); await nextTick(); group?.querySelectorAll<HTMLInputElement>('input[type=radio]').forEach(radio => { radio.checked = radio.value === calendarSystem.value; }); } }),
                  h("span", {}, system === "gregory" ? needText("DatePicker", "gregorianLabel", props.gregorianLabel, "calendarSwitchable is true") : needText("DatePicker", "hijriLabel", props.hijriLabel, "calendarSwitchable is true")),
                ]))),

              ]),
              h(Calendar, {
                ...(Object.fromEntries(Object.keys(calendarProps).map(key => [key, props[key as keyof typeof calendarProps]])) as object),
                calendar: calendarSystem.value,
                headingLevel: normalizeHeadingLevel(props.headingLevel, 2, 1),
                key: opening.value,
                label: sharedText("DatePicker", "calendarLabel", props.calendarLabel),
                ref: calendar,
                modelValue: model.value.value,
                "onUpdate:modelValue": (value: string) => {
                  if (!blocked()) { commit(value); open.value = false; }
                },
              }, slots),
            ],
          ),
        ]),
        undefined,
        field.id.value,
        props.error || !validationText.value ? '' : dateMessage(validationText.value),
      ));
  },
});
