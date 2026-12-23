// @vitest-environment jsdom
// CONTRACT.md "Angular outputs" is the list of every output; the package and the document change together.
import '@angular/compiler';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { reflectComponentType, type Type } from '@angular/core';
import { expect, it } from 'vitest';
import * as library from '@hawiyah/angular';

interface Directive { selectors: string[][]; inputs: Record<string, unknown>; outputs: Record<string, string> }
type Declared = { selector: string; value: boolean; inputs: string[]; outputs: string[] };
const declared: Declared[] = Object.values(library).flatMap(type => {
  if (typeof type !== 'function') return [];
  // The value controls are the components that Angular Forms can write to.
  const value = typeof type.prototype.writeValue === 'function'; const component = reflectComponentType(type as Type<unknown>);
  // A component for a button and an anchor is listed by the button: a link has no pressed state.
  if (component) return [{ selector: component.selector.split(',')[0]!, value, inputs: component.inputs.map(input => input.templateName), outputs: component.outputs.map(output => output.templateName) }];
  const directive = (type as unknown as { ɵdir?: Directive }).ɵdir; const [tag, attribute] = directive?.selectors[0] ?? [];
  return directive && tag !== undefined ? [{ selector: `${tag}[${attribute}]`, value, inputs: Object.keys(directive.inputs), outputs: Object.values(directive.outputs) }] : [];
});
const pairs = declared.flatMap(({ selector, outputs }) => outputs.map(output => `${selector} (${output})`)).sort();
const valueControls = declared.filter(entry => entry.value).map(entry => entry.selector);

const contract = readFileSync(resolve('CONTRACT.md'), 'utf8').replaceAll('\r\n', '\n');
const section = /\n## Angular outputs\n(.*?)\n## /s.exec(contract)![1]!;
const [states, events, actions] = section.split(/\n(?=Something that happened|An action with a name)/).map(part => [...part.matchAll(/^\| `(\w+)` \| (.+?) \| .+ \|$/gm)].map(([, output, components]) => ({ output: output!, components: [...components!.includes('the value controls') ? valueControls : [], ...Array.from(components!.matchAll(/`([^`]+)`/g), match => match[1]!)] })));

it('[OUTPUT-01] every output of the package is in the contract, on the components that have it, and nothing else is', () => {
  expect(valueControls.length).toBeGreaterThan(20); expect(pairs.length).toBeGreaterThan(100);
  expect([...states!, ...events!, ...actions!].flatMap(({ output, components }) => components.map(selector => `${selector} (${output})`)).sort()).toEqual(pairs);
});

it('[OUTPUT-01] a state is <state>Change with an input of its name, an event is a past participle, and no output has the name of a native event', () => {
  // Combobox reports its query and ContentNavigation its section; neither takes it as an input.
  const observable = ['hw-combobox (queryChange)', 'hw-content-navigation (currentChange)'];
  const single = states!.flatMap(({ output, components }) => { expect(output).toMatch(/^[a-z]\w*Change$/); return components.filter(selector => !declared.find(entry => entry.selector === selector)!.inputs.includes(output.slice(0, -'Change'.length))).map(selector => `${selector} (${output})`); });
  expect(single.sort()).toEqual(observable);
  expect(events!.map(({ output }) => output).filter(output => !/^(?:[a-z]+ed|markedRead)$/i.test(output))).toEqual([]);
  expect(actions!.map(({ output }) => output)).toEqual(['action', 'consent', 'feedback', 'copyResult']);
  for (const { output } of [...states!, ...events!, ...actions!]) expect(`on${output.toLowerCase()}` in window, output).toBe(false);
});
