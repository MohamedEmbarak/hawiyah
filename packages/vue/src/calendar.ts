import { computed, defineComponent, h, mergeProps, nextTick, onBeforeUpdate, onMounted, onBeforeUnmount, onUpdated, ref, useId, watch } from "vue";
import type { PropType, Ref, SetupContext, SlotsType, VNodeChild } from "vue";
import { getDateViolation, getDirection, isCalendarDateSupported, isDateInRange, moveCalendarDate } from "@hawiyah/core";
import type { CalendarDayState, CalendarSystem, HeadingLevel, WeekdayFormat } from "@hawiyah/core";
import { fillText, getCalendarDayName, getCalendarKeyTarget, getCalendarMonthChoices, getCalendarPage, getCalendarStep, getCalendarView, getRefusalRule, getSupportedRangeText, hasText, observeDisplayedMonths } from "@hawiyah/core/internal";
import type { CalendarCell, CalendarMonthChoices, DateRangeChoice, DateRangeRules } from "@hawiyah/core/internal";
import { Button } from "./button.js";
import { Icon } from "./icon.js";
import { Tooltip } from "./tooltip.js";
import { calendarOwner, controlHandle, hasContent, headingTag, joinIds, needText, optionalText, ownText, rootLabel, sharedText, useFormReset, useSettings, useTextOwner, useValue } from "./shared.js";

export function dateMessage(message: string) {
  return message.split(/([0-9٠-٩]{4}-[0-9٠-٩]{2}-[0-9٠-٩]{2})/u).map(part =>
    /^[0-9٠-٩]{4}-[0-9٠-٩]{2}-[0-9٠-٩]{2}$/u.test(part) ? h("bdi", { dir: "ltr" }, part) : part);
}

/** What a calendar takes alone, for a range and in a picker. */
export const calendarViewProps = {
  min: String,
  max: String,
  locale: String,
  /** Without it the calendar of the provider, else the Gregorian. */
  calendar: String as PropType<CalendarSystem>,
  weekStartsOn: { type: Number, default: 0 },
  /** Length of the weekday names above the days (default 'short'). A screen reader always gets the full names. */
  weekdayFormat: String as PropType<WeekdayFormat>,
  disabled: Boolean,
  readonly: Boolean,
  label: String,
  previousLabel: String,
  nextLabel: String,
  /** Names of a select for the month and of one for the year. The two are shown when both names are given. */
  monthLabel: String,
  yearLabel: String,
  unsupportedMessage: String,
  supportedRangeLabel: String,
  /** Accessible name of a day. Without it the full date. */
  getDayLabel: [String, Function] as PropType<string | ((value: string, day: CalendarDayState) => string)>,
  /** Days that cannot be chosen, beside those of `isDateDisabled`: Gregorian ISO dates, and days of the week from 0 for Sunday. */
  disabledDates: Array as PropType<readonly string[]>,
  disabledWeekdays: Array as PropType<readonly number[]>,
  /** Why a day cannot be chosen, shown when the reader tries to; `{date}` stands for the full date. Required as soon as a day can be unavailable. */
  unavailableMessage: String,
  /** The application still looks up which days are free: no day can be chosen, and `loadingMessage` says so. */
  loading: Boolean,
  loadingMessage: String,
  /** Level of the month heading, 1 to 6. */
  headingLevel: { type: Number as PropType<HeadingLevel>, default: 3 },
} as const;
/** What Calendar takes and DatePicker hands on. */
export const calendarProps = {
  ...calendarViewProps,
  modelValue: String,
  defaultValue: { type: String, default: "" },
  isDateDisabled: Function as PropType<(value: string) => boolean>,
  /** The reason for one day. It is used instead of `unavailableMessage` when it returns a text. */
  getUnavailableMessage: Function as PropType<(value: string) => string>,
  /** One month, or two side by side (default 1). */
  visibleMonths: { type: Number as PropType<1 | 2>, default: 1 },
} as const;
/** The month of a calendar that stands in a page. */
export const calendarMonthProps = {
  /** An ISO date in the first shown month. */
  month: String,
  defaultMonth: String,
} as const;
/** `day` is content below the number of a day; it is not interactive and no part of the name of the day. `footer` is a legend or another text below the days. */
export type CalendarSlots = SlotsType<{ day?: { day: CalendarDayState }; footer?: Record<string, never> }>;

type CalendarViewValues = Readonly<{
  min?: string; max?: string; locale?: string; calendar?: CalendarSystem; weekStartsOn: number; weekdayFormat?: WeekdayFormat; disabled: boolean; readonly: boolean;
  label?: string; previousLabel?: string; nextLabel?: string; monthLabel?: string; yearLabel?: string; unsupportedMessage?: string; supportedRangeLabel?: string;
  getDayLabel?: string | ((value: string, day: CalendarDayState) => string); disabledDates?: readonly string[]; disabledWeekdays?: readonly number[]; unavailableMessage?: string;
  loading: boolean; loadingMessage?: string; headingLevel: HeadingLevel; visibleMonths: 1 | 2; month?: string; defaultMonth?: string;
  isDateDisabled?: (value: string, start?: string) => boolean; getUnavailableMessage?: (value: string, start?: string) => string;
}>;
/** What differs between a calendar for a day and one for a range. */
export interface CalendarSelection {
  /** What is chosen, as one text, and the day of it that the months and the tab stop follow. */
  chosen: () => string;
  anchor: () => string;
  /** In a range calendar the choice, the day up to which it is shown, and the limits of a range. */
  range?: () => DateRangeChoice;
  reached?: () => string | undefined;
  limits?: () => Pick<DateRangeRules, "minDays" | "maxDays" | "allowUnavailable">;
  /** A free day was pressed. Returns what is chosen then, nothing while a range waits for its last day, and false when the day is not possible after all. */
  choose: (date: string) => string | undefined | false;
  /** What the status says about the choice the reader made, and what it asks for while one is under way. */
  chosenMessage?: () => string | undefined;
  prompt?: () => string | undefined;
  /** Puts the value back with the form. Returns what is asked for, which an application that holds the value gives later. */
  reset?: () => { chosen: string; anchor: string };
  /** The hidden input, for the form it belongs to. */
  field: Ref<HTMLInputElement | undefined>;
}

/** The calendar of Calendar, RangeCalendar and the pickers. Called in setup; returns what the component renders with. Internal: not exported from index.ts. */
export function useCalendar(owner: string, props: CalendarViewValues, { attrs, slots }: Pick<SetupContext, "attrs"> & { slots: { day?: (scope: { day: CalendarDayState }) => VNodeChild; footer?: (scope: Record<string, never>) => VNodeChild } }, reportMonth: (value: string) => void, selection: CalendarSelection) {
  const settings = useSettings();
  const locale = computed(() => sharedText(owner, "locale", props.locale, settings));
  const system = computed(() => sharedText(owner, "calendar", props.calendar, settings) ?? "gregory");
  const rules = () => ({ calendar: system.value, min: props.min, max: props.max, isDateDisabled: props.isDateDisabled, disabledDates: props.disabledDates, disabledWeekdays: props.disabledWeekdays, ...selection.limits?.() });
  const root = ref<HTMLElement>(), buttons = new Map<string, HTMLButtonElement>();
  // The months follow only a day inside min and max.
  const inLimits = (value: string) => isDateInRange(value, props.min, props.max) ? value : undefined;
  const firstMonth = (value: string) => props.defaultMonth ?? inLimits(value);
  const month = useValue<string | undefined>(() => props.month, firstMonth(selection.anchor()), (value) => { if (value) reportMonth(value); });
  // The day that had the focus last. Without one the view finds the tab stop: the chosen day, when it can be chosen.
  const focused = ref<string>();
  const shownMonths = ref(2), displayed = computed(() => props.visibleMonths === 2 ? shownMonths.value : 1);
  const view = computed(() => getCalendarView({ ...rules(), locale: locale.value!, month: month.value.value, value: selection.anchor(), range: selection.range?.(), reached: selection.reached?.(), weekStartsOn: props.weekStartsOn, weekdayFormat: props.weekdayFormat, months: props.visibleMonths, displayed: displayed.value, focused: focused.value, disabled: props.disabled, loading: props.loading }));
  const first = computed(() => view.value.months[0]!.first);
  /** Asks for another month, from the one asked for last: two presses in one task move two months. */
  function show(find: (shown: string) => string | undefined) {
    const held = month.asked(), shown = held && isDateInRange(held) ? held : first.value, next = find(shown);
    if (next !== undefined && getCalendarPage(next, shown, { calendar: system.value }) !== undefined) month.set(next);
  }
  // What the status says about one press. It goes with another value, another month and the end of a choice of two days.
  const message = ref<{ reason?: string; chosen?: string; month: string; start?: string }>();
  const said = computed(() => {
    const held = message.value;
    return held && held.start === selection.range?.().pending && (held.chosen ?? selection.chosen()) === selection.chosen() && getCalendarPage(held.month, first.value, { calendar: system.value }) === undefined ? held : undefined;
  });
  watch([() => selection.chosen(), () => locale.value && first.value, () => selection.range?.().pending], () => { if (message.value && !said.value) message.value = undefined; });
  let known = selection.chosen();
  watch(() => selection.chosen(), (value) => {
    if (value === known) return;
    known = value;
    // A value of the application is the new tab stop; the months follow only a day that they do not show.
    const day = selection.anchor(); focused.value = undefined;
    if (inLimits(day) && (!locale.value || displayed.value === 1 || getCalendarPage(day, first.value, { calendar: system.value, displayed: displayed.value }) !== undefined)) month.sync(day);
  });
  const resetNode = computed(() => selection.reset && (selection.field.value ?? root.value));
  useFormReset(resetNode, () => {
    const { chosen, anchor } = selection.reset!(), start = firstMonth(anchor) ?? (locale.value ? getCalendarView({ min: props.min, max: props.max, locale: locale.value, calendar: system.value }).months[0]!.first : undefined);
    known = chosen; focused.value = undefined; message.value = undefined;
    // The first month again, without one the month of today.
    if (props.month !== undefined) return;
    if (locale.value && start) show(() => start); else month.sync(start);
  });
  let watched: { destroy(): void } | undefined, drawn = 0;
  const watchMonths = () => {
    const count = root.value?.querySelectorAll(".hw-calendar-month").length ?? 0;
    if (count === drawn) return;
    drawn = count; watched?.destroy(); watched = root.value && observeDisplayedMonths(root.value, (count) => { shownMonths.value = count; });
  };
  onMounted(watchMonths); onBeforeUnmount(() => watched?.destroy());

  /** The element with the focus when it is a day of this calendar, and whether nothing in the page has the focus. */
  const active = () => (root.value?.getRootNode() as Document | ShadowRoot | undefined)?.activeElement;
  const activeDay = () => { const element = active(); return element?.matches(".hw-calendar-day") && root.value!.contains(element) ? element : undefined; };
  const handle = controlHandle(root, (element) => element.querySelector<HTMLElement>('.hw-calendar-day[tabindex="0"]'));
  // A day that gets the focus as soon as its month is there. The browser drops the focus of a day whose month goes.
  let wanted: string | undefined, held = false;
  onBeforeUpdate(() => { held ||= Boolean(activeDay()); });
  onUpdated(() => {
    watchMonths();
    const button = wanted && buttons.get(wanted), had = held, now = active(); held = false;
    if (button) { wanted = undefined; button.focus(); }
    else if (had && (!now || now === now.ownerDocument.body)) handle.focus();
  });
  function goTo(date: string) {
    const page = getCalendarPage(date, first.value, { calendar: system.value, displayed: displayed.value });
    if (page === undefined) { buttons.get(date)?.focus(); return; }
    message.value = undefined; wanted = date; show(() => page);
  }
  // Another calendar system shows other days: the one that has the focus stays in view and keeps it.
  watch(system, () => { if (locale.value && focused.value && activeDay()) { wanted = focused.value; goTo(focused.value); } });

  const fullDate = (value: string) => getCalendarDayName(value, { locale: locale.value!, calendar: system.value });
  function turn(find: (shown: string) => string | undefined) { focused.value = undefined; message.value = undefined; show(find); }
  function press({ day, refused }: CalendarCell, button: HTMLElement) {
    // Safari gives a pressed button no focus.
    button.focus();
    if (props.readonly || props.loading) return;
    const start = selection.range?.().pending, next = refused ? false : selection.choose(day.value);
    if (next === false) { message.value = { reason: day.value, month: first.value, start }; return; }
    if (next !== undefined) { known = next; message.value = { chosen: next, month: day.outside ? day.value : first.value }; }
    if (day.outside) show(() => day.value);
  }
  function dayButton(cell: CalendarCell, column: number, dayLabel: ((value: string, day: CalendarDayState) => string) | undefined) {
    const { day, refused, tabStop } = cell;
    return h("button", {
      ref: (element: unknown) => {
        if (element) buttons.set(day.value, element as HTMLButtonElement);
        else buttons.delete(day.value);
      },
      type: "button",
      class: "hw-calendar-day",
      "data-date": day.value,
      "data-outside": day.outside ? "true" : undefined,
      "data-content": slots.day ? "true" : undefined,
      "aria-label": dayLabel?.(day.value, day) || fullDate(day.value),
      "aria-current": day.today ? "date" : undefined,
      "aria-disabled": refused && !day.disabled ? "true" : undefined,
      disabled: day.disabled,
      tabindex: tabStop ? 0 : -1,
      onFocus: () => {
        focused.value = day.value; wanted = undefined;
        if (message.value?.reason !== undefined && message.value.reason !== day.value) message.value = undefined;
        // The month is remembered by the day, so that another calendar system shows the month of this day.
        if (!day.outside) month.sync(column ? moveCalendarDate(day.value, -column, "month", system.value) : day.value);
      },
      onBlur: (event: FocusEvent) => { if (event.relatedTarget) wanted = undefined; },
      onKeydown: (event: KeyboardEvent) => {
        const target = getCalendarKeyTarget(day.value, event, { calendar: system.value, min: props.min, max: props.max, weekStartsOn: props.weekStartsOn, rtl: getDirection(event.currentTarget as Element) === "rtl" });
        if (target === undefined) return;
        event.preventDefault(); goTo(target);
      },
      onClick: (event: MouseEvent) => press(cell, event.currentTarget as HTMLElement),
    }, slots.day ? [h("span", { class: "hw-calendar-day-number" }, day.label), h("span", { class: "hw-calendar-day-content" }, [slots.day({ day })])] : day.label);
  }
  const generated = `hw-${useId()}`;
  const labelName = owner.endsWith("Picker") ? "calendarLabel" : "label";
  /** The calendar with `inputs`, the hidden inputs of the component, as its last children. */
  function render(inputs: VNodeChild) {
    const { "aria-labelledby": labelledBy } = attrs, id = String(attrs.id ?? generated), monthId = `${id}-month`;
    const label = rootLabel(owner, props.label, attrs, labelName), hijri = system.value === "islamic-umalqura", whenHijri = "calendar is 'islamic-umalqura'";
    const section = mergeProps(attrs, { ref: root, id, class: ["hw-calendar", selection.range && "hw-range-calendar"], "aria-label": label, "data-calendar": system.value });
    // No built-in locale: without the application's locale nothing that Intl would produce is rendered (no header, weekdays or grid).
    if (!needText(owner, "locale", props.locale)) return h("section", section, [inputs]);
    const unsupportedText = hijri ? needText(owner, "unsupportedMessage", props.unsupportedMessage, whenHijri) : undefined;
    const rangeText = hijri ? needText(owner, "supportedRangeLabel", props.supportedRangeLabel, whenHijri) : undefined;
    const rule = getRefusalRule(rules()), unavailableText = rule ? needText(owner, "unavailableMessage", props.unavailableMessage, rule) : undefined;
    const loadingText = props.loading ? needText(owner, "loadingMessage", props.loadingMessage, "loading is true") : undefined;
    // One of the two asks for the selects, so a provider that holds both for other components never adds them.
    const chooses = hasText(props.monthLabel) || hasText(props.yearLabel);
    const monthText = chooses ? needText(owner, "monthLabel", props.monthLabel, "yearLabel is given") : undefined, yearText = chooses ? needText(owner, "yearLabel", props.yearLabel, "monthLabel is given") : undefined;
    const dayLabel = ownText(owner, "getDayLabel", props.getDayLabel), names = { previous: needText(owner, "previousLabel", props.previousLabel), next: needText(owner, "nextLabel", props.nextLabel) };
    const { weekdays, months, hasPrevious, hasNext } = view.value;
    const choices = monthText !== undefined && yearText !== undefined ? getCalendarMonthChoices({ month: first.value, locale: locale.value!, calendar: system.value, min: props.min, max: props.max }) : undefined;
    const chooser = (part: "month" | "year", name: string | undefined, options: (CalendarMonthChoices["years"][number] & { disabled?: boolean })[]) => h("select", {
      class: `hw-select hw-calendar-${part}-select`, "data-size": "sm", "aria-label": name, form: "", value: first.value, disabled: props.disabled,
      onChange: (event: Event) => {
        const select = event.currentTarget as HTMLSelectElement;
        const target = select.value;
        turn(() => target);
        // An application that keeps its month renders nothing, so the select is put back here.
        void nextTick(() => { select.value = first.value; });
      },
    }, options.map((option) => h("option", { key: option.label, value: option.value, selected: option.selected, disabled: option.disabled }, option.label)));
    // `disabled` would take the focus from the button that has just shown the last month.
    const monthButton = (way: "previous" | "next", allowed: boolean) => h(Button, {
      variant: "ghost",
      class: way === "next" ? "hw-calendar-next" : "hw-calendar-prev",
      "aria-label": names[way],
      disabled: props.disabled,
      "aria-disabled": !props.disabled && !allowed ? "true" : undefined,
      onClick: () => turn((shown) => getCalendarStep(shown, way, { calendar: system.value, min: props.min, max: props.max, displayed: displayed.value })),
    }, () => h(Icon, { name: way === "next" ? "arrow-right-01" : "arrow-left-01", size: "md" }));
    const reason = said.value?.reason, own = reason === undefined ? undefined : props.getUnavailableMessage?.(reason, selection.range?.().pending);
    const unsupported = (selection.range?.().value ?? [selection.anchor()]).some((date) => isDateInRange(date) && !isCalendarDateSupported(date, system.value));
    const news = props.loading ? loadingText
      : reason !== undefined ? hasText(own) ? own : unavailableText && fillText(owner, "unavailableMessage", unavailableText, { date: fullDate(reason) })
      : selection.prompt?.() ?? (said.value?.chosen !== undefined ? selection.chosenMessage?.() : undefined) ?? (unsupported ? unsupportedText : undefined);
    const footer = slots.footer?.({});
    return h("section", mergeProps(section, { "data-months": props.visibleMonths }), [
      // The name of the region for keys is the name of the calendar and the month. Inside it there are only controls and
      // live regions, because a screen reader reads no other text there.
      h("div", { class: "hw-calendar-months", role: "application", "aria-labelledby": joinIds(labelledBy ?? (label ? id : undefined), monthId) },
        months.map((shown, index) => {
          const headingId = index ? `${monthId}-${index + 1}` : monthId;
          return h("div", { key: index, class: "hw-calendar-month" }, [
            h("header", { class: "hw-calendar-header" }, [
              index === 0 && monthButton("previous", hasPrevious),
              h("div", { class: "hw-calendar-heading" }, [
                h(headingTag(props.headingLevel, 3), { id: headingId, class: choices && index === 0 ? "hw-sr-only" : undefined, "aria-live": "polite", "aria-atomic": "true" }, shown.label),
                choices && index === 0 && chooser("month", monthText, choices.months),
                choices && index === 0 && chooser("year", yearText, choices.years),
                hijri && index === 0 && h(Tooltip, { class: "hw-calendar-info", content: getSupportedRangeText(rangeText) }, () => h("span", { tabindex: 0, role: "img", class: "hw-calendar-info-icon hw-tooltip-trigger", "aria-label": rangeText }, h(Icon, { name: "information-circle" }))),
              ]),
              index === 0 && monthButton("next", hasNext),
            ]),
            h("table", { class: "hw-calendar-grid", role: "grid", "aria-multiselectable": selection.range ? "true" : undefined, "aria-readonly": props.readonly || undefined, "aria-busy": props.loading ? "true" : undefined, "aria-labelledby": headingId }, [
              h("thead", {}, h("tr", {}, weekdays.map(({ text, compact, texts, name }) => h("th", { key: name, scope: "col" }, text === name && !compact ? text : [
                h("span", { class: "hw-calendar-weekday", "aria-hidden": "true" }, compact ? [h("span", { "data-names": texts }, text), h("span", { class: "hw-calendar-weekday-compact" }, compact)] : text),
                h("span", { class: "hw-sr-only" }, name),
              ])))),
              // A week is keyed by its first day, so that a day which stays keeps its element, and the focus with it.
              h("tbody", {}, shown.weeks.map((week) => h("tr", { key: week[0]!.day.value }, week.map((cell) => cell.empty ? h("td", { key: cell.day.value, role: "gridcell" })
                : h("td", { key: cell.day.value, role: "gridcell", "aria-selected": cell.day.selected, "data-range": cell.day.range, "data-preview": cell.preview }, dayButton(cell, index, dayLabel)))))),
            ]),
          ]);
        })),
      // One status element from the first render, so a later message is announced and a month change repeats nothing.
      h("p", { class: "hw-calendar-message", role: "status" }, news ? [props.loading && h("span", { class: "hw-spinner", "data-size": "sm", "aria-hidden": "true" }), dateMessage(news)] : undefined),
      hasContent(footer) && h("div", { class: "hw-calendar-footer" }, [footer]),
      inputs,
    ]);
  }
  return { render, rules, root, handle };
}

export const Calendar = defineComponent({
  name: "HwCalendar",
  inheritAttrs: false,
  props: {
    ...calendarProps,
    ...calendarMonthProps,
    /** The name under which the form submits the ISO date, and the id of a form that is not around the calendar. */
    name: String,
    form: String,
    /** Said once after the reader chose a day. */
    getSelectedMessage: Function as PropType<(value: string) => string>,
  },
  emits: {
    "update:modelValue": (_value: string) => true,
    "update:month": (_value: string) => true,
  },
  slots: Object as CalendarSlots,
  setup(props, { attrs, slots, emit, expose }) {
    const owner = useTextOwner(calendarOwner, "Calendar"), field = ref<HTMLInputElement>();
    const model = useValue(() => props.modelValue, props.defaultValue, (value) => emit("update:modelValue", value));
    const { render, rules, handle } = useCalendar(owner, props, { attrs, slots }, (value) => emit("update:month", value), {
      chosen: () => model.value.value,
      anchor: () => model.value.value,
      // A picker hears a choice of the chosen day too, because it closes.
      choose: (date) => { if (owner !== "Calendar" && date === model.value.value) emit("update:modelValue", date); else model.set(date); return date; },
      chosenMessage: () => model.value.value ? optionalText(props.getSelectedMessage?.(model.value.value)) : undefined,
      // The calendar of a picker is no control of the form around it: the picker resets it.
      reset: owner === "Calendar" ? () => { model.set(props.defaultValue); return { chosen: props.defaultValue, anchor: props.defaultValue }; } : undefined,
      field,
    });
    expose(handle);
    return () => render((props.name !== undefined || props.form !== undefined) && h("input", {
      ref: field,
      type: "hidden",
      name: props.name,
      form: props.form,
      // A form never submits a date that the calendar would not let the reader choose.
      value: getDateViolation(model.value.value, rules()) === "" ? model.value.value : "",
      disabled: props.disabled,
    }));
  },
});
