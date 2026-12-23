import { existsSync, readFileSync } from 'node:fs';
const id = process.argv[2], ok = process.env.OUTCOME === 'success';
const log = (existsSync('try.log') ? readFileSync('try.log', 'utf8') : 'no output').replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '').replace(/\r/g, '');
const escape = (text) => text.replaceAll('%', '%25').replaceAll('\n', '%0A');
const lines = log.split('\n');
const sums = lines.filter((line) => /^\s*(Test Files|Tests|\d+ (passed|failed|skipped|flaky|did not run))\b/.test(line)).map((line) => line.trim());
if (ok) { console.log('::notice title=' + id + '::' + escape(sums.join(' | ') || 'passed')); process.exit(0); }
// The part that explains the failure: the list of failed tests of vitest, the numbered failures of Playwright, else the errors or the end.
let from = lines.findIndex((line) => /Failed (Tests|Suites) \d+/.test(line));
if (from < 0) from = lines.findIndex((line) => /^\s+1\) /.test(line));
let part = from >= 0 ? lines.slice(from) : lines.filter((line) => /error|Error|ERR_|✘/.test(line)).slice(0, 80).concat('', '--- the end of the output', lines.slice(-40));
part = part.filter((line) => !/^\s*\[\d+\/\d+\]/.test(line) && !/^\s*(✓|·)/.test(line) && !/node_modules\/(\.pnpm\/)?(vitest|@vitest)/.test(line)).join('\n').replace(/⎯{4,}/g, '⎯⎯⎯').replace(/─{4,}/g, '───').replace(/\n{3,}/g, '\n\n');
const size = 3600, most = 9, pieces = [];
for (let rest = part; rest && pieces.length < most;) { let end = rest.length <= size ? rest.length : rest.lastIndexOf('\n', size); if (end < size / 2) end = Math.min(size, rest.length); pieces.push(rest.slice(0, end)); rest = rest.slice(end).replace(/^\n/, ''); if (!rest) break; if (pieces.length === most) pieces[most - 1] += '\n(cut)'; }
console.log('::error title=' + id + ' 0::' + escape(sums.join(' | ') || 'failed before a test ran'));
pieces.forEach((piece, i) => console.log('::error title=' + id + ' ' + (i + 1) + '::' + escape(piece)));
