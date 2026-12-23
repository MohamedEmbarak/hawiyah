import { expect, it } from 'vitest';
it('a try that fails with a difference', () => { expect({ a: 1, words: ['one', 'two'] }).toEqual({ a: 2, words: ['one', '100 % <b>two</b>'] }); });
it('a second one', () => { expect('x').toBe('y'); });
