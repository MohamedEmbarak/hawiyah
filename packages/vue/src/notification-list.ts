import { defineComponent, h, mergeProps, onUpdated, ref, useId } from "vue";
import type { PropType, Slot, SlotsType } from "vue";
import { prepareRemovalFocus } from "@hawiyah/core";
import type { HeadingLevel } from "@hawiyah/core";
import { Button } from "./button.js";
import { Badge } from "./badge.js";
import { Link } from "./link.js";
import { headingTag, listener, listens, needText, optionalText, textOf } from "./shared.js";

export interface NotificationItem {
  id: string;
  title: string;
  description?: string;
  /** Machine-readable ISO value of the date; shown only through dateLabel. */
  dateTime?: string;
  dateLabel?: string;
  read?: boolean;
  href?: string;
}
export const NotificationList = defineComponent({
  name: "HwNotificationList",
  inheritAttrs: false,
  props: {
    items: {
      type: Array as PropType<readonly NotificationItem[]>,
      required: true,
    },
    // The visible heading that names the list; an application aria-label or aria-labelledby replaces it.
    label: String,
    emptyMessage: { type: String, required: true },
    unreadLabel: String,
    getMarkReadLabel: [String, Function] as PropType<string | ((item: NotificationItem) => string)>,
    getDismissLabel: [String, Function] as PropType<string | ((item: NotificationItem) => string)>,
    /** Level of the list heading, 1 to 6; the item titles are one level below it. */
    headingLevel: { type: Number as PropType<HeadingLevel>, default: 2 },
    // A listener is also a rendering input: the mark-read and dismiss actions are rendered only while @read / @dismiss is bound.
    onRead: listener<[id: string]>(), onDismiss: listener<[id: string]>(),
  },
  slots: Object as SlotsType<{ item?: Slot<{ item: NotificationItem; index: number }> }>,
  setup(props, { attrs, emit, slots }) {
    const id = useId();
    const region = ref<HTMLElement>();
    const itemLabel = (name: "getMarkReadLabel" | "getDismissLabel", item: NotificationItem, when: string) => textOf("NotificationList", name, props[name], [item], when);
    // After an action, focus goes to the same control of the next item, else the previous one, else the list.
    let pending: (() => void) | undefined;
    // After every render: the application may take the item away only after a confirmation or its server's answer.
    onUpdated(() => pending?.());
    const act = (event: MouseEvent, control: string, notify: () => void) => {
      if (region.value) pending = prepareRemovalFocus(region.value, event.currentTarget as HTMLElement, { item: ":scope > ul > li", control, fallback: region.value });
      notify();
    };
    return () => {
      const named = !!optionalText(attrs["aria-label"]) || !!optionalText(attrs["aria-labelledby"]);
      const heading = named ? optionalText(props.label) : needText("NotificationList", "label", props.label);
      const unread = needText("NotificationList", "unreadLabel", props.unreadLabel);
      const actions = listens(props.onRead) || listens(props.onDismiss);
      return h(
        "section",
        mergeProps(attrs, {
          ref: region,
          class: "hw-notification-list",
          tabindex: attrs.tabindex ?? (actions ? -1 : undefined),
          "aria-labelledby": attrs["aria-labelledby"] ?? (heading && !optionalText(attrs["aria-label"]) ? `${id}-title` : undefined),
        }),
        [
          heading && h(headingTag(props.headingLevel, 2), { id: `${id}-title` }, heading),
          props.items.length
            ? h(
                "ul",
                {},
                props.items.map((item, index) => {
                  const markRead = !item.read && listens(props.onRead) ? itemLabel("getMarkReadLabel", item, "a read listener is bound") : undefined;
                  return h(
                    "li",
                    { key: item.id, "data-state": item.read ? "read" : "unread" },
                    [
                      h(headingTag(props.headingLevel, 2, 1), {}, item.href ? h(Link, { href: item.href }, () => item.title) : item.title),
                      !item.read && unread && h(Badge, { tone: "info" }, () => unread),
                      item.description && h("p", {}, item.description),
                      item.dateLabel && h("time", { datetime: item.dateTime }, item.dateLabel),
                      slots.item?.({ item, index }),
                      markRead &&
                        h(
                          Button,
                          {
                            variant: "ghost",
                            "data-hw-mark-read": "",
                            onClick: (event: MouseEvent) => act(event, "[data-hw-mark-read]", () => emit("read", item.id)),
                          },
                          () => markRead,
                        ),
                      listens(props.onDismiss) && h(
                        Button,
                        {
                          variant: "ghost",
                          "data-hw-dismiss": "",
                          "aria-label": itemLabel("getDismissLabel", item, "a dismiss listener is bound"),
                          onClick: (event: MouseEvent) => act(event, "[data-hw-dismiss]", () => emit("dismiss", item.id)),
                        },
                        () => h('span', { class: 'hw-icon', 'data-icon': 'cancel-01', 'data-size': 'md', 'aria-hidden': 'true' }),
                      ),
                    ],
                  );
                }),
              )
            : h("p", {}, needText("NotificationList", "emptyMessage", props.emptyMessage)),
        ],
      );
    };
  },
});
