// data-table: requests in an area with a height of its own. The header, the totals, the first and the last column stay in
// view; the rows can be sorted, chosen and opened; one row says why it cannot be chosen. A row is open and one is chosen, and
// a second chosen key belongs to another page.
import { dataTableCase } from '../shared/tables';

export default dataTableCase(false);
