import { afterEach, describe, expect, it } from 'vitest';
import { palette } from './look';

const palettes = ([['dga', 'light'], ['dga', 'dark'], ['hawiyah', 'light'], ['hawiyah', 'dark']] as const).map(([theme, mode]) => palette(theme, mode));
afterEach(() => { document.body.replaceChildren(); });

describe.each(palettes.map(look => [look.name, look] as const))('%s', (_, look) => {
  it('[CODE-13] the words around the code are legible on its surface: the title, the message of a failed copy, a line number and the button that shows more', () => {
    document.body.innerHTML = '<div class="hw-code-snippet hw-code-block"><div class="hw-code-block-header"><span class="hw-code-block-title">request.json</span><div class="hw-code-block-actions"><span class="hw-copy" data-state="failed"><span class="hw-copy-message">Not copied</span></span></div></div><pre class="hw-code-block-content"><code><span class="hw-code-line">x</span></code></pre><div class="hw-code-block-more"><button class="hw-button" data-variant="ghost" data-size="sm">More</button></div></div>';
    // The colours of code name those of the page.
    const paint = (selector: string, property = 'color', pseudo = '') => look.style(document.querySelector(selector)!, property, pseudo).replace(/var\(--hw-([\w-]+)\)/u, (_, name: string) => look.token(name));
    const surface = paint('.hw-code-block', 'background-color');
    for (const [name, colour] of Object.entries({ title: paint('.hw-code-block-title'), message: paint('.hw-copy-message'), number: paint('.hw-code-line', 'color', '::before'), button: paint('.hw-button') })) expect(look.ratio(colour, surface), `${name}: ${colour} on ${surface}`).toBeGreaterThanOrEqual(4.5);
  });
});
