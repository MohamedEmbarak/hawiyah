// The parts of the components. packages/styles/parts holds one file for each component; the build joins them into
// @hawiyah/styles/parts.json, and the tables of packages/styles/README.md are written from them.
//   node scripts/parts.mjs                     writes the tables of the README
//   node scripts/parts.mjs --page <id> [id]    prints the tables of a component page: its parts, and its custom properties
import { readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const styles = join(import.meta.dirname, '../packages/styles'), folder = join(styles, 'parts');
export const readme = join(styles, 'README.md');

/** `{ [id]: { name, note?, parts, properties? } }`. A part has `class`, `element`, `description` and `since`, the version that
 * brought it, and when they apply: `attributes`, the states that the component writes; `authored`, those that an application
 * writes itself; `recipe`, a class for HTML that no component renders; `hook`, a class without a rule of its own; `note`.
 * Both lists of attributes give each name its values: `""` is an attribute without a value, and an empty list is any value. */
export const readParts = () => Object.fromEntries(readdirSync(folder).filter(file => file.endsWith('.json')).map(file => file.slice(0, -'.json'.length)).sort()
  .map(id => [id, JSON.parse(readFileSync(join(folder, `${id}.json`), 'utf8'))]));

const code = text => `\`${text}\``, row = cells => `| ${cells.map(cell => cell.replaceAll('|', '\\|')).join(' | ')} |`;
const table = (head, rows) => [row(head), row(head.map(() => '---')), ...rows.map(row)].join('\n');
const written = attributes => Object.entries(attributes ?? {}).map(([name, values]) => code(values.some(Boolean) ? `${name}="${values.join('|')}"` : name)).join(', ');
const states = part => [written(part.attributes), part.authored && `your own ${written(part.authored)}`].filter(Boolean).join(', ');
const elements = part => part.element === '*' ? 'any' : part.element.split(', ').map(code).join(', ');
const words = item => [item.description, item.note].filter(Boolean).join(' ');

/** The three tables of the README by the name of their place. */
export const tables = files => ({
  components: table(['Component', 'Classes and attributes'], Object.values(files).map(({ name, note, parts }) => [name, [
    parts.filter(part => !part.recipe).map(part => [code(part.class), states(part)].filter(Boolean).join(' with ')).join('; '), note,
  ].filter(Boolean).join('. ')]).filter(([, cell]) => cell)),
  recipes: table(['Class', 'Element', 'Attributes', 'What it does'], Object.values(files).flatMap(({ parts }) => parts.filter(part => part.recipe).map(part => [code(part.class), elements(part), states(part), words(part)]))),
  properties: table(['Property', 'Default', 'What it sets'], Object.values(files).flatMap(({ properties = [] }) => properties.map(property => [code(property.name), code(property.default), words(property)]))),
});

/** The tables of a component page, under the name of its first file. */
export const pageTables = files => {
  const parts = files.flatMap(file => file.parts), properties = files.flatMap(file => file.properties ?? []), notes = files.flatMap(file => file.note ?? []);
  return [
    parts.length && `Table: Parts of ${files[0].name}\n\n${table(['Class', 'Element', 'States', 'What it is', 'Since'], parts.map(part => [code(part.class), elements(part), states(part), words(part), part.since]))}`, ...notes,
    properties.length && `Table: Custom properties of ${files[0].name}\n\n${table(['Property', 'Default', 'What it sets', 'Since'], properties.map(property => [code(property.name), code(property.default), words(property), property.since]))}`,
  ].filter(Boolean).join('\n\n');
};

/** What the two tables on the page of a component say and the files do not, and the other way round. */
export const staleRows = (text, files, id) => {
  const rows = content => content.split('\n').filter(line => line.startsWith('|'));
  const own = text.replaceAll('\r\n', '\n').split(/^(?=Table: )/m).filter(block => /^Table: (?:Parts|Custom properties) of /.test(block)).flatMap(rows);
  // A page may hold the parts of several components.
  const all = new Set(Object.values(files).flatMap(file => rows(pageTables([file]))));
  return own.length ? [...own.filter(line => !all.has(line)), ...rows(pageTables([files[id]])).filter(line => !own.includes(line))] : [];
};

/** The text of the README with the tables of today between their marks. */
export const withTables = (text, files) => Object.entries(tables(files)).reduce((all, [name, content]) => {
  const start = `<!-- parts: ${name} -->`, end = `<!-- /parts: ${name} -->`, from = all.indexOf(start), to = all.indexOf(end);
  if (from < 0 || to < from) throw new Error(`packages/styles/README.md has no place for the table "${name}"`);
  return `${all.slice(0, from + start.length)}\n${content}\n${all.slice(to)}`;
}, text);

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(import.meta.filename)) {
  const files = readParts(), page = process.argv.indexOf('--page');
  if (page < 0) writeFileSync(readme, withTables(readFileSync(readme, 'utf8').replaceAll('\r\n', '\n'), files));
  else console.log(pageTables(process.argv.slice(page + 1).map(id => files[id] ?? (() => { throw new Error(`packages/styles/parts/${id}.json does not exist`); })())));
}
