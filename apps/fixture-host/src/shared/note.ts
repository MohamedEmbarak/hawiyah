/** Writes down what a component reports, for the test: a line "<id> <kind> <value>" for each call, on the root of the adapter. */
export const noteOn = (root: HTMLElement) => (id: string, kind: string, value: unknown): void => { root.dataset.fixtureLog = `${root.dataset.fixtureLog ?? ''}${id} ${kind} ${JSON.stringify(value)}\n`; };
