import { choice } from './choice.js';

export const Radio = choice('radio', value => typeof value === 'string' ? value : '');
