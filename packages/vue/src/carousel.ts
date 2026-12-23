import { defineComponent, h, mergeProps, onBeforeUnmount, onMounted, ref, watch } from "vue";
import type { PropType, VNodeChild } from "vue";
import { bindCarousel, getCarouselState, getCarouselVisible } from "@hawiyah/core/internal";
import type { CarouselMotion, CarouselState } from "@hawiyah/core/internal";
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
    /** How many slides stand side by side at most: two from 40rem of the width of the carousel, three from 64rem, four from
     * 80rem. `index` is the first one in view, and the arrows, the indicators and a swipe turn a page. */
    slidesPerView: { type: Number as PropType<1 | 2 | 3 | 4>, default: 1 },
    /** Name of each indicator and the live status while several slides are in view. Required with `slidesPerView` above 1. */
    getPageLabel: [String, Function] as PropType<string | ((page: number, pages: number) => string)>,
    /** Shows the start of the next slide at the end of the row; a press on it turns a page. */
    peek: Boolean,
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
    // Unknown on the server and in the first render, when the stylesheet alone lays the slides out.
    const fit = ref<number>();
    const stateOf = (held: number) => getCarouselState(held, props.slides.length, getCarouselVisible(props.slidesPerView, fit.value), props.loop);
    const pageLabel = ({ visible, starts }: CarouselState, page: number) => visible > 1
      ? textOf("Carousel", "getPageLabel", props.getPageLabel, [page + 1, starts.length], "slidesPerView is above 1")
      : slideLabel(starts[page]! + 1, props.slides.length);
    const select = (request: (from: CarouselState) => number | undefined) => {
      const from = stateOf(model.asked()), next = request(from);
      if (next !== undefined && next !== from.index) model.set(next);
    };
    let motion: CarouselMotion | undefined;
    onMounted(() => {
      motion = bindCarousel(root.value!, track.value!, {
        getState: () => stateOf(model.value.value),
        canSwipe: () => props.swipe,
        onTurn: (direction) => select((from) => (direction > 0 ? from.next : from.previous)),
        onFit(room, first) {
          const { index, visible } = stateOf(model.value.value); fit.value = room;
          // Another width keeps the first slide in view, except at the end of the row.
          const next = stateOf(index); if (!first && next.visible !== visible) model.set(next.index);
        },
      });
    });
    onBeforeUnmount(() => motion?.destroy());
    watch(() => props.slidesPerView, () => motion?.measure(), { flush: "post" });
    return () => {
      const total = props.slides.length;
      const state = stateOf(model.value.value), current = state.index, end = current + state.visible, pages = state.starts.length;
      const most = getCarouselVisible(props.slidesPerView), several = most > 1;
      return h(
        "section",
        mergeProps(attrs, {
          ref: root,
          class: "hw-carousel",
          "data-hw-carousel-ready": "",
          "data-hw-swipe": props.swipe ? undefined : "false",
          "data-hw-slides-per-view": several ? most : undefined,
          "data-hw-peek": props.peek ? "" : undefined,
          ...cssValue("--hw-carousel-index", current),
          role: "region",
          "aria-roledescription": optionalText(props.carouselDescription),
          "aria-label": rootLabel("Carousel", props.label, attrs),
        }),
        [
          h("div", { class: "hw-carousel-viewport hw-carousel-slides" }, [h("div", { ref: track, class: "hw-carousel-track" }, props.slides.map((slide, index) => {
            const away = index < current || index >= end;
            return h(
              "div",
              {
                key: slide.id,
                class: "hw-carousel-slide",
                role: "group",
                "aria-roledescription": optionalText(props.slideDescription),
                "aria-label": slideLabel(index + 1, total),
                hidden: away,
                inert: away ? true : undefined,
                "aria-hidden": away ? "true" : undefined,
                "data-hw-peeking": props.peek && index === end ? "" : undefined,
              },
              [slots.slide?.({ item: slide, index }) ?? slide.content],
            );
          })), !total && h("p", {class: "hw-carousel-empty"}, needText("Carousel", "emptyLabel", props.emptyLabel))]),
          h("div", { class: "hw-carousel-controls hw-inline", "data-hw-slide-count": several ? total : undefined }, [
            props.showIndicators && total > 0 && h("div", {class: "hw-carousel-pagination", role: "group", "aria-label": needText("Carousel", "indicatorsLabel", props.indicatorsLabel, "showIndicators is on")}, state.starts.map((start, page) => h("button", {class: "hw-carousel-dot", key: page, type: "button", "aria-label": pageLabel(state, page), "aria-current": page === state.page ? "true" : undefined, onClick: () => select(() => start)}))),
            h("div", {class: "hw-carousel-arrows"}, [
              h(Button, {class: "hw-carousel-arrow", variant: "secondary", type: "button", "data-hw-previous": "", "aria-label": needText("Carousel", "previousLabel", props.previousLabel), disabled: pages < 2, "aria-disabled": pages > 1 && state.previous === undefined ? "true" : undefined, onClick: () => select((from) => from.previous)}),
              h(Button, {class: "hw-carousel-arrow", variant: "secondary", type: "button", "data-hw-next": "", "aria-label": needText("Carousel", "nextLabel", props.nextLabel), disabled: pages < 2, "aria-disabled": pages > 1 && state.next === undefined ? "true" : undefined, onClick: () => select((from) => from.next)}),
            ]),
            h(
              "span",
              { class: "hw-carousel-status hw-sr-only", role: "status", "aria-live": "polite" },
              total ? pageLabel(state, state.page) : needText("Carousel", "emptyLabel", props.emptyLabel),
            ),
          ]),
        ],
      );
    };
  },
});
