import { defineComponent, h, mergeProps, useId } from "vue";
import type { PropType, SlotsType } from "vue";
import type { ConsentChoice, HeadingLevel } from "@hawiyah/core";
import { Button } from "./button.js";
import { Link } from "./link.js";
import { headingTag, listener, listens, needText, optionalText, useValue } from "./shared.js";
import type { PlainSlot } from "./shared.js";
export type { ConsentChoice } from "@hawiyah/core";

export const CookieConsent = defineComponent({
  name: "HwCookieConsent",
  inheritAttrs: false,
  props: {
    open: { type: Boolean, default: undefined },
    defaultOpen: { type: Boolean, default: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    acceptLabel: { type: String, required: true },
    rejectLabel: { type: String, required: true },
    preferencesLabel: String,
    policyHref: String,
    policyLabel: String,
    variant: String as PropType<"banner">,
    /** Level of the title, 1 to 6. */
    headingLevel: { type: Number as PropType<HeadingLevel>, default: 2 },
    // The preferences action is rendered only while @preferences is bound.
    onPreferences: listener<[]>(),
  },
  emits: {
    "update:open": (_value: boolean) => true,
    consent: (_choice: ConsentChoice) => true,
    preferences: () => true,
  },
  slots: Object as SlotsType<{ default?: PlainSlot }>,
  setup(props, { attrs, slots, emit }) {
    const id = useId();
    const model = useValue(
      () => props.open,
      props.defaultOpen,
      (v) => emit("update:open", v),
    );
    // Nothing is stored; the application places focus once the region closes.
    const choose = (choice: ConsentChoice) => { emit("consent", choice); model.set(false); };
    return () => {
      const title = needText("CookieConsent", "title", props.title);
      const description = needText("CookieConsent", "description", props.description);
      return h(
        "section",
        mergeProps(attrs, {
          class: "hw-cookie-consent",
          "aria-labelledby": attrs["aria-labelledby"] ?? (title && !optionalText(attrs["aria-label"]) ? `${id}-title` : undefined),
          "data-variant": props.variant ?? attrs["data-variant"],
          hidden: !model.value.value,
        }),
        [
          title && h(headingTag(props.headingLevel, 2), { id: `${id}-title` }, title),
          description && h("p", {}, description),
          props.policyHref && h(Link, { href: props.policyHref }, () => needText("CookieConsent", "policyLabel", props.policyLabel, "policyHref is set")),
          slots.default?.(),
          h("div", { class: "hw-button-group" }, [
            h(Button, { onClick: () => choose("accepted") }, () => needText("CookieConsent", "acceptLabel", props.acceptLabel)),
            h(Button, { variant: "secondary", onClick: () => choose("rejected") }, () => needText("CookieConsent", "rejectLabel", props.rejectLabel)),
            listens(props.onPreferences) && h(
              Button,
              { variant: "ghost", onClick: () => emit("preferences") },
              () => needText("CookieConsent", "preferencesLabel", props.preferencesLabel, "a preferences listener is bound"),
            ),
          ]),
        ],
      );
    };
  },
});
