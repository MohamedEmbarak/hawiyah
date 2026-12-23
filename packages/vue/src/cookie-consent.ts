import { defineComponent, h, mergeProps, useId } from "vue";
import type { PropType } from "vue";
import type { ConsentChoice, HeadingLevel } from "@hawiyah/core";
import { Button } from "./button.js";
import { consentFlowProps, useConsentFlow } from "./consent-flow.js";
import { Link } from "./link.js";
import { headingTag, listener, listens, needText, optionalText } from "./shared.js";
export type { ConsentChoice, ConsentStatus } from "@hawiyah/core";

/** Accept or Reject emits `consent`; nothing is stored. Then the region closes, or it shows `successMessage` until the reader
 * hides it or takes the choice back. The application places the focus after it closes, or names it with `finalFocus`. */
export const CookieConsent = defineComponent({
  name: "HwCookieConsent",
  inheritAttrs: false,
  props: {
    ...consentFlowProps,
    title: { type: String, required: true },
    description: { type: String, required: true },
    acceptLabel: { type: String, required: true },
    rejectLabel: { type: String, required: true },
    preferencesLabel: String,
    policyHref: String,
    policyLabel: String,
    /** The look of both choices, which never differ. */
    choiceVariant: { type: String as PropType<"primary" | "secondary">, default: "primary" },
    /** `top`: a band over the whole width at the top of the page, which covers nothing. `banner`: fixed at the bottom of the window. */
    variant: String as PropType<"top" | "banner">,
    /** Level of the title, 1 to 6. */
    headingLevel: { type: Number as PropType<HeadingLevel>, default: 2 },
    // The preferences action is rendered only while @preferences is bound.
    onPreferences: listener<[]>(),
  },
  // Without preferences and undo: Vue does not update a component when only a listener named here is bound or removed.
  emits: {
    "update:open": (_value: boolean) => true,
    consent: (_choice: ConsentChoice) => true,
  },
  setup(props, { attrs, slots, emit }) {
    const id = useId();
    const flow = useConsentFlow("CookieConsent", props, emit);
    // The keys keep the elements apart: a button of the question never becomes one of the answer, with the focus on it.
    const question = () => {
      const description = needText("CookieConsent", "description", props.description);
      return [
        description && h("p", { key: "description" }, description),
        props.policyHref && h(Link, { key: "policy", href: props.policyHref }, () => needText("CookieConsent", "policyLabel", props.policyLabel, "policyHref is set")),
        slots.default?.(),
        flow.error(),
        h("div", { key: "question", class: "hw-button-group" }, [
          h(Button, { variant: props.choiceVariant, ...flow.button("accept", () => emit("consent", "accepted")) }, () => needText("CookieConsent", "acceptLabel", props.acceptLabel)),
          h(Button, { variant: props.choiceVariant, ...flow.button("reject", () => emit("consent", "rejected")) }, () => needText("CookieConsent", "rejectLabel", props.rejectLabel)),
          // Quieter than the choices, so that it does not look like a third answer.
          listens(props.onPreferences) && h(
            Button,
            { variant: props.choiceVariant === "primary" ? "secondary" : "ghost", ...flow.other(() => (emit as (event: string) => void)("preferences")) },
            () => needText("CookieConsent", "preferencesLabel", props.preferencesLabel, "a preferences listener is bound"),
          ),
        ]),
      ];
    };
    return () => {
      const title = needText("CookieConsent", "title", props.title);
      return h(
        "section",
        mergeProps(attrs, {
          ref: flow.region,
          class: "hw-cookie-consent",
          "aria-labelledby": attrs["aria-labelledby"] ?? (title && !optionalText(attrs["aria-label"]) ? `${id}-title` : undefined),
          "data-variant": props.variant ?? attrs["data-variant"],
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
