import { defineComponent, h, mergeProps, onBeforeUnmount, onMounted, ref } from "vue";
import type { PropType, VNodeChild } from "vue";
import { bindCarousel, getCarouselState } from "@hawiyah/core/internal";
import type { CarouselState } from "@hawiyah/core/internal";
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
    /** Whether a finger or a pen turns the slides. */
    swipe: { type: Boolean, default: true },
  },
  emits: { "update:index": (_value: number) => true },
  setup(props, { attrs, slots, emit }) {
    const model = useValue(
      () => props.index,
      props.defaultIndex,
      (v) => emit("update:index", v),
    );
    const slideLabel = (position: number, total: number) => textOf("Carousel", "getSlideLabel", props.getSlideLabel, [position, total]);
    const root = ref<HTMLElement>(), track = ref<HTMLElement>();
    const stateOf = (held: number) => getCarouselState(held, props.slides.length, 1, props.loop);
    const select = (request: (from: CarouselState) => number | undefined) => {
      const from = stateOf(model.asked()), next = request(from);
      if (next !== undefined && next !== from.index) model.set(next);
    };
    let motion: { destroy(): void } | undefined;
    onMounted(() => {
      motion = bindCarousel(root.value!, track.value!, {
        getState: () => stateOf(model.value.value),
        canSwipe: () => props.swipe,
        onTurn: (direction) => select((from) => (direction > 0 ? from.next : from.previous)),
      });
    });
    onBeforeUnmount(() => motion?.destroy());
    return () => {
      const total = props.slides.length;
      const state = stateOf(model.value.value), current = state.index;
      return h(
        "section",
        mergeProps(attrs, {
          ref: root,
          class: "hw-carousel",
          "data-hw-carousel-ready": "",
          "data-hw-swipe": props.swipe ? undefined : "false",
          ...cssValue("--hw-carousel-index", current),
          role: "region",
          "aria-roledescription": optionalText(props.carouselDescription),
          "aria-label": rootLabel("Carousel", props.label, attrs),
        }),
        [
          h("div", { class: "hw-carousel-viewport hw-carousel-slides" }, [h("div", { ref: track, class: "hw-carousel-track" }, props.slides.map((slide, index) =>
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
            props.showIndicators && total > 0 && h("div", {class: "hw-carousel-pagination", role: "group", "aria-label": needText("Carousel", "indicatorsLabel", props.indicatorsLabel, "showIndicators is on")}, props.slides.map((slide, index) => h("button", {class: "hw-carousel-dot", key: slide.id, type: "button", "aria-label": slideLabel(index + 1, total), "aria-current": index === current ? "true" : undefined, onClick: () => select(() => index)}))),
            h("div", {class: "hw-carousel-arrows"}, [
              h(Button, {class: "hw-carousel-arrow", variant: "secondary", type: "button", "data-hw-previous": "", "aria-label": needText("Carousel", "previousLabel", props.previousLabel), disabled: total < 2, "aria-disabled": total > 1 && state.previous === undefined ? "true" : undefined, onClick: () => select((from) => from.previous)}),
              h(Button, {class: "hw-carousel-arrow", variant: "secondary", type: "button", "data-hw-next": "", "aria-label": needText("Carousel", "nextLabel", props.nextLabel), disabled: total < 2, "aria-disabled": total > 1 && state.next === undefined ? "true" : undefined, onClick: () => select((from) => from.next)}),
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
