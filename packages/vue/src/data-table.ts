import { defineComponent, h, mergeProps, useId } from "vue";
import type { PropType, Slot, SlotsType, VNodeChild } from "vue";
import { sortRows } from "@hawiyah/core";
import { Icon } from "./icon.js";
import { needText, optionalText, ownText, useValue } from "./shared.js";

export interface DataTableColumn<Row = Record<string, unknown>> {
  key: string;
  label: string;
  sortable?: boolean;
  rowHeader?: boolean;
  cell?: (row: Row, index: number) => VNodeChild;
}
export const DataTable = defineComponent({
  name: "HwDataTable",
  inheritAttrs: false,
  props: {
    variant: String as PropType<'default' | 'striped' | 'bordered'>,
    size: String as PropType<'sm' | 'md' | 'lg'>,
    wrapperProps: Object as PropType<Record<string, unknown>>,
    emptyMessage: {type: String, required: true},
    columns: { type: Array as PropType<readonly DataTableColumn[]>, required: true },
    rows: {
      type: Array as PropType<readonly Record<string, unknown>[]>,
      required: true,
    },
    caption: { type: String, required: true },
    sortKey: String,
    defaultSortKey: { type: String, default: "" },
    sortDirection: String as PropType<"ascending" | "descending">,
    defaultSortDirection: {
      type: String as PropType<"ascending" | "descending">,
      default: "ascending",
    },
    locale: String,
    rowKey: Function as PropType<
      (row: Record<string, unknown>, index: number) => string | number
    >,
    getSortLabel: [String, Function] as PropType<
      string | ((column: DataTableColumn, direction: "ascending" | "descending") => string)
    >,
  },
  emits: {
    "update:sortKey": (_value: string) => true,
    "update:sortDirection": (_value: "ascending" | "descending") => true,
  },
  slots: Object as SlotsType<{ [name: `cell-${string}`]: Slot<{ row: Record<string, unknown>; index: number; column: DataTableColumn }> | undefined }>,
  setup(props, { attrs, slots, emit }) {
    const captionId = useId();
    const key = useValue(
      () => props.sortKey,
      props.defaultSortKey,
      (v) => emit("update:sortKey", v),
    );
    const direction = useValue(
      () => props.sortDirection,
      props.defaultSortDirection,
      (v) => emit("update:sortDirection", v),
    );
    return () => {
      // Sorting compares text with the application's locale; without it the rows keep their source order.
      const locale = needText("DataTable", "locale", props.locale);
      const rows = key.value.value && locale
        ? sortRows(
            props.rows,
            key.value.value,
            direction.value.value,
            locale,
          )
        : props.rows;
      return h("div", mergeProps({ class: "hw-table-wrap hw-data-table", tabindex: 0, role: "region", "aria-labelledby": captionId }, props.wrapperProps ?? {}), [
        h("table", mergeProps(attrs, { class: "hw-table", "data-variant": props.variant ?? attrs["data-variant"], "data-size": props.size ?? attrs["data-size"] }), [
          h("caption", {id: captionId}, props.caption),
          h(
            "thead",
            {},
            h(
              "tr",
              {},
              props.columns.map((column) => {
                const active = column.key === key.value.value;
                const next =
                  active && direction.value.value === "ascending"
                    ? "descending"
                    : "ascending";
                return h(
                  "th",
                  {
                    key: column.key,
                    scope: "col",
                    "aria-sort": column.sortable
                      ? active
                        ? direction.value.value
                        : "none"
                      : undefined,
                  },
                  column.sortable
                    ? h(
                        "button",
                        {
                          type: "button",
                          class: "hw-button",
                          "data-variant": "ghost",
                          "data-size": "md",
                          "aria-label": optionalText(ownText("DataTable", "getSortLabel", props.getSortLabel)?.(column, next)),
                          onClick: () => {
                            const again = key.asked() === column.key && direction.asked() === "ascending";
                            key.set(column.key);
                            direction.set(again ? "descending" : "ascending");
                          },
                        },
                        [
                          column.label,
                          h(Icon, {
                            size: "sm",
                            name: active
                              ? direction.value.value === "ascending"
                                ? "arrow-up-02"
                                : "arrow-down-02"
                              : "arrow-data-transfer-vertical",
                          }),
                        ],
                      )
                    : column.label,
                );
              }),
            ),
          ),
          h(
            "tbody",
            {},
            rows.length ? rows.map((row, index) =>
              h(
                "tr",
                { key: props.rowKey?.(row, index) ?? index },
                props.columns.map((column) =>
                  h(
                    column.rowHeader ? "th" : "td",
                    {
                      key: column.key,
                      scope: column.rowHeader ? "row" : undefined,
                    },
                    slots[`cell-${column.key}` as const]?.({ row, index, column }) ??
                      column.cell?.(row, index) ??
                      String(row[column.key] ?? ""),
                  ),
                ),
              ),
            ) : h("tr", {}, h("td", {colspan: props.columns.length || 1}, needText("DataTable", "emptyMessage", props.emptyMessage))),
          ),
        ]),
      ]);
    };
  },
});
