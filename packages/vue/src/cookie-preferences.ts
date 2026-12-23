import { computed, defineComponent, h, mergeProps, useId } from "vue";
import type { PropType, SlotsType } from "vue";
import { sameValue } from "@hawiyah/core";
import type { CookieCategory, HeadingLevel } from "@hawiyah/core";
import { getCookieSelection } from "@hawiyah/core/internal";
import { Button } from "./button.js";
import { Collapsible } from "./collapsible.js";
import { consentFlowProps, useConsentFlow } from "./consent-flow.js";
import { Link } from "./link.js";
import { hasContent, headingTag, needText, optionalText, ownText, textOf, useValue } from "./shared.js";
import { Switch } from "./switch.js";
export type { ConsentStatus, CookieCategory } from "@hawiyah/core";

/** The kinds of cookies of a service, each with a switch. A button emits `save` with the ids that are on; nothing is stored
 * and no script is blocked. Then the settings stay as they are, or `successMessage` takes their place until the reader hides it
 * or takes the choice back. The region is named by its `title` heading, or by an aria-label or aria-labelledby, as inside a
 * dialog that has the title. */
export const CookiePreferences = defineComponent({
  name: "HwCookiePreferences",
  inheritAttrs: false,
  props: {
    ...consentFlowProps,
    categories: { type: Array as PropType<readonly CookieCategory[]>, required: true },
    /** The ids of the categories that are on. The required ones are on without being named here, and every report holds them. */
    selected: Array as PropType<readonly string[]>,
    defaultSelected: { type: Array as PropType<readonly string[]>, default: () => [] },
    /** Heading and accessible name of the region. Required unless an aria-label or aria-labelledby names it. */
    title: String,
    description: String,
    /** Says beside a required category that it is always on. Required with such a category. */
    requiredLabel: String,
    /** The button that saves the present choice. */
    confirmLabel: { type: String, required: true },
    /** The button that leaves only the required categories on. */
    rejectLabel: { type: String, required: true },
    /** The button that switches every category on. Not rendered without it. */
    acceptLabel: String,
    /** The look of reject and accept, which never differ. The button that saves the present choice is the main one. */
    choiceVariant: { type: String as PropType<"primary" | "secondary">, default: "secondary" },
    policyHref: String,
    policyLabel: String,
    /** Text that opens the #details of a category: a function, or a string with {label}. Required with that slot. A category
     * for which it is empty has no details. */
    getDetailsLabel: [String, Function] as PropType<string | ((category: CookieCategory) => string)>,
    /** Level of the title, 1 to 6. */
    headingLevel: { type: Number as PropType<HeadingLevel>, default: 2 },
  },
  // Without undo: Vue does not update a component when only a listener named here is bound or removed.
  emits: {
    "update:open": (_value: boolean) => true,
    "update:selected": (_selected: string[]) => true,
    save: (_selected: string[]) => true,
  },
  slots: Object as SlotsType<{
    default?: Record<string, never>;
    /** Shown in a Collapsible below a category, such as the list of its cookies. */
    details?: { item: CookieCategory; index: number };
  }>,
  setup(props, { attrs, slots, emit }) {
    const name = "CookiePreferences", id = useId();
    const model = useValue<readonly string[]>(() => props.selected, props.defaultSelected, (selected) => emit("update:selected", [...selected]));
    const on = computed(() => getCookieSelection(props.categories, model.value.value));
    // What the application holds may name no required category, or stand in another order: only a change of the choice is reported.
    const choose = (next: (now: string[]) => readonly string[]) => {
      const now = getCookieSelection(props.categories, model.asked()), chosen = getCookieSelection(props.categories, next(now));
      if (!sameValue(chosen, now)) model.set(chosen);
      return [...chosen];
    };
    // Undo shows the switches as they were when the button was pressed.
    let before: readonly string[] = [];
    const flow = useConsentFlow(name, props, emit, { stays: true, restore: () => { choose(() => before); } });
    const save = (next: (now: string[]) => readonly string[]) => () => { emit("save", choose((now) => next((before = now)))); };
    const entry = (category: CookieCategory, index: number) => {
      const control = `${id}-${index}`, word = category.required && needText(name, "requiredLabel", props.requiredLabel, "a category is required");
      const label = slots.details && textOf(name, "getDetailsLabel", props.getDetailsLabel, [category], "a details slot is given");
      const content = label ? slots.details!({ item: category, index }) : undefined;
      return h("li", { key: category.id }, [
        h(Switch, {
          id: control, label: category.label, hint: category.description, modelValue: on.value.includes(category.id), readonly: Boolean(category.required) || flow.saving(),
          "aria-describedby": word ? `${control}-required` : undefined, "onUpdate:modelValue": (checked: boolean) => choose((now) => (checked ? [...now, category.id] : now.filter((other) => other !== category.id))),
        }),
        word && h("span", { class: "hw-cookie-preferences-required", id: `${control}-required` }, word),
        label && hasContent(content) && h(Collapsible, { label }, () => content),
      ]);
    };
    // The keys keep the elements apart: a button of the question never becomes one of the answer, with the focus on it.
    const question = () => {
      const accept = ownText(name, "acceptLabel", props.acceptLabel);
      return [
        optionalText(props.description) && h("p", { key: "description" }, props.description),
        props.policyHref && h(Link, { key: "policy", href: props.policyHref }, () => needText(name, "policyLabel", props.policyLabel, "policyHref is set")),
        slots.default?.({}),
        h("ul", { key: "list", class: "hw-cookie-preferences-list", role: "list" }, props.categories.map(entry)),
        flow.error(),
        h("div", { key: "question", class: "hw-button-group" }, [
          h(Button, flow.button("confirm", save((now) => now)), () => needText(name, "confirmLabel", props.confirmLabel)),
          h(Button, { variant: props.choiceVariant, ...flow.button("reject", save(() => [])) }, () => needText(name, "rejectLabel", props.rejectLabel)),
          accept && h(Button, { variant: props.choiceVariant, ...flow.button("accept", save(() => props.categories.map((category) => category.id))) }, () => accept),
        ]),
      ];
    };
    return () => {
      const named = optionalText(attrs["aria-label"]) || optionalText(attrs["aria-labelledby"]);
      const title = named ? optionalText(props.title) : needText(name, "title", props.title);
      return h(
        "section",
        mergeProps(attrs, {
          ref: flow.region,
          class: "hw-cookie-preferences",
          "aria-labelledby": attrs["aria-labelledby"] ?? (title && !named ? `${id}-title` : undefined),
          hidden: flow.hidden(),
        }),
        [
          title && h(headingTag(props.headingLevel, 2), { key: "title", id: `${id}-title`, hidden: flow.answered() || undefined }, title),
          ...(flow.answered() ? flow.answer() : question()),
        ],
      );
    };
  },
});
