import { defineComponent, h, mergeProps } from "vue";
import type { PropType, Slot, SlotsType, VNodeChild } from "vue";
import { Button } from "./button.js";
import { cssValue, needText, optionalText, rootLabel, textOf, useValue } from "./shared.js";

export interface CarouselSlide {
  id: string;
  content?: VNodeChild;
}
export const Carousel = defineComponent({
  name: "HwCarousel",
  inheritAttrs: false,
  props: {
    slides: {
      type: Array as PropType<readonly CarouselSlide[]>,
      required: true,
    },
    label: String,
    index: Number,
    defaultIndex: { type: Number, default: 0 },
    previousLabel: String,
    nextLabel: String,
    showIndicators: { type: Boolean, default: true },
    indicatorsLabel: String,
    emptyLabel: { type: String, required: true },
    carouselDescription: String,
    slideDescription: String,
    getSlideLabel: [String, Function] as PropType<string | ((position: number, total: number) => string)>,
    loop: Boolean,
  },
  emits: { "update:index": (_value: number) => true },
  slots: Object as SlotsType<{ slide?: Slot<{ item: CarouselSlide; index: number }> }>,
  setup(props, { attrs, slots, emit }) {
    const model = useValue(
      () => props.index,
      props.defaultIndex,
      (v) => emit("update:index", v),
    );
    const slideLabel = (position: number, total: number) => textOf("Carousel", "getSlideLabel", props.getSlideLabel, [position, total]);
    return () => {
      const total = props.slides.length;
      const shown = (held: number) => Math.max(0, Math.min(total - 1, Number.isFinite(held) ? Math.floor(held) : 0));
      const current = shown(model.value.value);
      const select = (requested: number) => {
        if (!total) return;
        const next = props.loop ? ((requested % total) + total) % total : Math.max(0, Math.min(total - 1, requested));
        if (next !== shown(model.asked())) model.set(next);
      };
      const step = (by: number) => select(shown(model.asked()) + by);
      return h(
        "section",
        mergeProps(attrs, {
          class: "hw-carousel",
          "data-hw-carousel-ready": "",
          ...cssValue("--hw-carousel-index", current),
          role: "region",
          "aria-roledescription": optionalText(props.carouselDescription),
          "aria-label": rootLabel("Carousel", props.label, attrs),
        }),
        [
          h("div", { class: "hw-carousel-viewport hw-carousel-slides" }, [h("div", { class: "hw-carousel-track" }, props.slides.map((slide, index) =>
            h(
              "div",
              {
                key: slide.id,
                class: "hw-carousel-slide",
                role: "group",
                "aria-roledescription": optionalText(props.slideDescription),
                "aria-label": slideLabel(index + 1, total),
                hidden: index !== current,
                inert: index !== current ? true : undefined,
                "aria-hidden": index !== current ? "true" : undefined,
              },
              [slots.slide?.({ item: slide, index }) ?? slide.content],
            ),
          )), !total && h("p", {class: "hw-carousel-empty"}, needText("Carousel", "emptyLabel", props.emptyLabel))]),
          h("div", { class: "hw-carousel-controls hw-inline" }, [
            props.showIndicators && total > 0 && h("div", {class: "hw-carousel-pagination", role: "group", "aria-label": needText("Carousel", "indicatorsLabel", props.indicatorsLabel, "showIndicators is on")}, props.slides.map((slide, index) => h("button", {class: "hw-carousel-dot", key: slide.id, type: "button", "aria-label": slideLabel(index + 1, total), "aria-current": index === current ? "true" : undefined, onClick: () => select(index)}))),
            h("div", {class: "hw-carousel-arrows"}, [
              h(Button, {class: "hw-carousel-arrow", variant: "secondary", type: "button", "data-hw-previous": "", "aria-label": needText("Carousel", "previousLabel", props.previousLabel), disabled: total < 2, "aria-disabled": total > 1 && !props.loop && current === 0 ? "true" : undefined, onClick: () => step(-1)}),
              h(Button, {class: "hw-carousel-arrow", variant: "secondary", type: "button", "data-hw-next": "", "aria-label": needText("Carousel", "nextLabel", props.nextLabel), disabled: total < 2, "aria-disabled": total > 1 && !props.loop && current === total - 1 ? "true" : undefined, onClick: () => step(1)}),
            ]),
            h(
              "span",
              { class: "hw-carousel-status hw-sr-only", role: "status", "aria-live": "polite" },
              total ? slideLabel(current + 1, total) : needText("Carousel", "emptyLabel", props.emptyLabel),
            ),
          ]),
        ],
      );
    };
  },
});
