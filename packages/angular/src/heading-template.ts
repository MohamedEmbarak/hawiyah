/** A heading whose level the application chooses, for a component template: Angular cannot bind an element name, so the six
 * elements are written out. `level` is the template expression of a level from core normalizeHeadingLevel, and `attributes`
 * starts with a space. Internal: not exported from public-api.ts. */
export function headingTemplate(level: string, content: string, attributes = ''): string {
  return `@switch (${level}) {@case (1) {<h1${attributes}>${content}</h1>}@case (2) {<h2${attributes}>${content}</h2>}@case (3) {<h3${attributes}>${content}</h3>}@case (4) {<h4${attributes}>${content}</h4>}@case (5) {<h5${attributes}>${content}</h5>}@case (6) {<h6${attributes}>${content}</h6>}}`;
}
