// Prints every failure in a few lines. Used for tries on another machine, whose output is cut after some thousand characters.
export default class {
  constructor() { this.failed = new Map(); this.passed = 0; }
  onTestEnd(test, result) {
    if (result.status === 'passed') { this.passed += 1; this.failed.delete(test.id); return; }
    if (result.status === 'skipped') return;
    const said = result.errors.map((error) => (error.message ?? String(error.value)).replace(/\u001b\[[0-9;]*m/g, '').split('\n').filter((line) => line.trim() && !/^\s*(Call log|- waiting for|at )/.test(line)).slice(0, Number(process.env.BRIEF_LINES ?? 14)).map((line) => line.slice(0, 260)).join('\n   '));
    const place = result.errors[0]?.location; this.failed.set(test.id, `${test.titlePath().filter(Boolean).slice(2).join(' > ')}${place ? ` (line ${place.line})` : ''}\n   ${said.slice(0, 3).join('\n   ')}`);
  }
  onError(error) { console.log(`  1) ${error.message?.slice(0, 3000)}`); }
  onEnd() {
    let count = 0;
    for (const text of this.failed.values()) console.log(`  ${count += 1}) ${text}\n`);
    console.log(`  ${this.failed.size} failed\n  ${this.passed} passed`);
  }
}
