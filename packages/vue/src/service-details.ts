import { defineComponent, h, mergeProps, useId } from "vue";
import type { PropType, VNodeArrayChildren, VNodeChild } from "vue";
import type { HeadingLevel } from "@hawiyah/core";
import type { DescriptionItem } from "./description-list.js";
import { Icon } from "./icon.js";
import { Link } from "./link.js";
import { hasContent, headingTag, needText, ownText } from "./shared.js";
import { serviceFacts } from "./service-card.js";

/** One step: its content, and a title above it. */
export interface ServiceStep {
  id?: string;
  title?: string;
  content: VNodeChild;
}
/** A document that the reader needs. With `href` its name is a link to the file, and `meta` says what the file is, in one
 * text such as "PDF, 240 KB". Without `href` it is a name with its description. */
export interface ServiceDocument {
  id?: string;
  label: string;
  href?: string;
  description?: VNodeChild;
  meta?: string;
}
/** With `steps`, `documents`, `metadataLabel`, `#contact` or `#faq` the facts stand in a card beside the rest, and
 * `#contact`, `#faq` and `#action` follow them there. */
export const ServiceDetails = defineComponent({
  name: "HwServiceDetails",
  inheritAttrs: false,
  props: {
    title: { type: String, required: true },
    description: String,
    /** The main facts of the service. */
    metadata: {
      type: Array as PropType<readonly DescriptionItem[]>,
      default: () => [],
    },
    /** Heading of the card of the facts; required when the facts, #contact or #faq stand in it. */
    metadataLabel: String,
    steps: {
      type: Array as PropType<readonly (string | ServiceStep)[]>,
      default: () => [],
    },
    /** Heading of the steps; required when steps has entries. */
    stepsLabel: String,
    requirements: {
      type: Array as PropType<readonly string[]>,
      default: () => [],
    },
    /** Heading of the requirements; required when requirements has entries. */
    requirementsLabel: String,
    documents: {
      type: Array as PropType<readonly ServiceDocument[]>,
      default: () => [],
    },
    /** Heading of the documents; required when documents has entries. */
    documentsLabel: String,
    /** Level of the title, 1 to 6; the headings of the parts are one level below it. */
    headingLevel: { type: Number as PropType<HeadingLevel>, default: 2 },
  },
  setup(props, { attrs, slots }) {
    const generated = useId();
    const inner = (attributes: Record<string, unknown>, content: string) => h(headingTag(props.headingLevel, 2, 1), attributes, content);
    const section = (name: "steps" | "requirements" | "documents", list: VNodeChild) => {
      const heading = needText("ServiceDetails", `${name}Label`, props[`${name}Label`], `${name} are given`);
      return h("section", {}, [heading && inner({}, heading), list]);
    };
    const document = (item: ServiceDocument, index: number, base: unknown): VNodeArrayChildren => {
      const meta = item.meta ? `${String(base)}-document-${index + 1}` : undefined;
      return [
        ...(item.href ? [h(Link, { href: item.href, "aria-describedby": meta }, () => [h(Icon, { name: "download-01" }), item.label])] : [h(Icon, { name: "file-01" }), item.label]),
        ...(meta ? [" ", h("bdi", { class: "hw-service-document-meta", id: meta }, item.meta)] : []),
        item.description ? h("div", { class: "hw-service-document-description" }, [item.description] as VNodeArrayChildren) : null,
      ];
    };
    const step = (item: ServiceStep) => [item.title && h("div", { class: "hw-service-step-title" }, item.title), h("div", {}, [item.content] as VNodeArrayChildren)];
    return () => {
      const { steps, requirements, documents, metadataLabel } = props, contact = slots.contact?.(), faq = slots.faq?.();
      const header = h("header", {}, [
        h(headingTag(props.headingLevel, 2), {}, props.title),
        props.description && h("p", {}, props.description),
      ]);
      const facts = serviceFacts(props.metadata);
      const conditions = requirements.length > 0 && section("requirements", h("ul", {}, requirements.map((item, index) => h("li", { key: index }, slots.requirement?.({ item, index }) ?? item))));
      if (!steps.length && !documents.length && !ownText("ServiceDetails", "metadataLabel", metadataLabel) && !hasContent(contact) && !hasContent(faq))
        return h("article", mergeProps(attrs, { class: "hw-service-details" }), [header, facts, conditions, slots.default?.(), slots.action && h("footer", {}, slots.action())]);
      const base = attrs.id ?? generated, action = slots.action?.(), described = Boolean(facts) || hasContent(contact) || hasContent(faq);
      const name = described ? needText("ServiceDetails", "metadataLabel", metadataLabel, "the facts, contact or faq stand in a card") : metadataLabel;
      return h("article", mergeProps(attrs, { class: "hw-service-details", "data-layout": "columns" }), [
        header,
        h("div", { class: "hw-service-layout" }, [
          h("div", { class: "hw-service-main" }, [
            steps.length > 0 && section("steps", h("ol", { class: "hw-service-steps", role: "list" }, steps.map((item, index) => h("li", { key: (typeof item === "object" && item.id) || index }, slots.step?.({ item, index }) ?? (typeof item === "string" ? item : step(item)))))),
            conditions,
            documents.length > 0 && section("documents", h("ul", { class: "hw-service-documents", role: "list" }, documents.map((item, index) => h("li", { key: item.id ?? index }, slots.document?.({ item, index }) ?? document(item, index, base))))),
            slots.default?.(),
          ]),
          (described || hasContent(action)) && h("aside", { class: "hw-service-aside", "aria-labelledby": name ? `${String(base)}-facts` : undefined }, [name && inner({ id: `${String(base)}-facts` }, name), facts, contact, faq, action]),
        ]),
      ]);
    };
  },
});
