// What the event hw:change carries, by the name of the component. It is read from the on<Name> options of every factory
// that index.ts exports, so that an event with a key that no option has, or with another type, does not compile.
// change-event.ts gives the public names.
import type * as factories from './index.js';
import type { ComboboxOptions } from './combobox.js';
import type { DataTableOptions } from './data-table.js';

/** `onExpandedChange` reports `expanded`, `onAction` reports `action`. */
type Key<Option> = Option extends `on${infer State}Change` ? Uncapitalize<State> : Option extends `on${infer Event}` ? Uncapitalize<Event> : never;
/** An option reports its argument, or true when it has none. */
type Value<Option> = Option extends (...values: infer Values) => unknown ? Values extends [] ? true : Values[0] : never;
/** One of the options: a controller reports each of them in an event of its own. */
type OneOf<Options, Name extends keyof Options = keyof Options> = Name extends `on${string}` ? { [Detail in Key<Name>]: Value<NonNullable<Options[Name]>> } : never;
/** All options at once, for a controller whose event always carries every key. */
type AllOf<Options> = { [Name in keyof Options as Key<Name>]-?: Value<NonNullable<Options[Name]>> };
/** The label of the chosen option comes with its value. */
type Labelled<Detail> = Detail extends { value: string } ? { value: string; label: string } : Detail;

type OptionsOf<Factory> = Factory extends (element: never, options?: infer Options) => unknown ? NonNullable<Options> : never;
/** A sort reports its two states and both of them as one value; each list of keys has an event of its own. */
type SortOptions = 'onSortKeyChange' | 'onSortDirectionChange' | 'onSort';
interface SeveralKeys {
  Combobox: Labelled<OneOf<ComboboxOptions>>;
  DataTable: AllOf<Pick<DataTableOptions, SortOptions>> | OneOf<Omit<DataTableOptions, SortOptions>>;
}
type Component<Export> = Export extends `create${infer Name}` ? Name : never;
export type ChangeDetails = { [Export in keyof typeof factories as Component<Export>]: Component<Export> extends keyof SeveralKeys ? SeveralKeys[Component<Export>] : OneOf<OptionsOf<(typeof factories)[Export]>> };
