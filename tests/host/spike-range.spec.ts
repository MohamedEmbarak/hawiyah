import { expect, test } from '@playwright/test';

// Two range inputs in one grid cell that take no pointer, while their thumbs do.
const page$ = (more = '') => `<style>
  body { margin: 40px; } .box { display: grid; inline-size: 420px; touch-action: pan-y; background: #eee; }
  input { grid-area: 1 / 1; appearance: none; margin: 0; inline-size: 100%; block-size: 40px; background: transparent; pointer-events: none; }
  input::-webkit-slider-runnable-track { block-size: 6px; background: transparent; }
  input::-moz-range-track { block-size: 6px; background: transparent; }
  input::-webkit-slider-thumb { appearance: none; pointer-events: auto; box-sizing: border-box; inline-size: 20px; block-size: 20px; margin-block-start: -7px; border: 2px solid red; border-radius: 50%; background: green; }
  input::-moz-range-thumb { pointer-events: auto; box-sizing: border-box; inline-size: 20px; block-size: 20px; border: 2px solid red; border-radius: 50%; background: green; }
  ${more}
</style><div class="box" id="box"><input id="lower" type="range" min="0" max="100" value="20"><input id="upper" type="range" min="0" max="100" value="60"></div>`;

for (const dir of ['ltr', 'rtl'] as const) test(`spike: a thumb takes the pointer (${dir})`, async ({ page }) => {
  await page.setContent(`<!doctype html><html dir="${dir}"><body>${page$()}</body></html>`);
  await page.evaluate(() => { const log: string[] = []; (window as unknown as { log: string[] }).log = log; const box = document.getElementById('box')!; for (const type of ['pointerdown', 'pointerup', 'input', 'change', 'focusin']) box.addEventListener(type, event => log.push(`${type}:${(event.target as Element).id}`)); });
  const box = (await page.locator('#box').boundingBox())!, at = (share: number) => { const x = 10 + share * (box.width - 20); return box.x + (dir === 'rtl' ? box.width - x : x); }, y = box.y + box.height / 2;
  const values = () => page.evaluate(() => ['lower', 'upper'].map((id) => (document.getElementById(id) as HTMLInputElement).value));
  const drag = async (from: number, to: number) => { await page.mouse.move(at(from), y); await page.mouse.down(); await page.mouse.move(at((from + to) / 2), y, { steps: 4 }); await page.mouse.move(at(to), y, { steps: 4 }); await page.mouse.up(); };
  await drag(0.2, 0.3); const first = await values(), log = await page.evaluate(() => (window as unknown as { log: string[] }).log.splice(0));
  await drag(0.6, 0.8); const second = await values();
  await page.mouse.click(at(0.5), y); const third = await values(), press = await page.evaluate(() => (window as unknown as { log: string[] }).log.splice(0));
  // Forth and back to where it began.
  await page.mouse.move(at(0.3), y); await page.mouse.down(); await page.mouse.move(at(0.4), y, { steps: 3 }); await page.mouse.move(at(0.3), y, { steps: 3 }); await page.mouse.up();
  const back = await values(), backLog = await page.evaluate(() => (window as unknown as { log: string[] }).log.splice(0));
  throw new Error(`SHOW ${JSON.stringify({ dir, first, second, third, back, log: log.join(' '), press: press.slice(-4).join(' '), backLog: backLog.join(' ') })}`);
  expect(first).toEqual(['30', '60']); expect(second).toEqual(['30', '80']); expect(third).toEqual(['30', '80']);
  expect(press.at(-1)).toBe('pointerup:box');
});

test('spike: a grip on the thumb beside its centre, and a drag that goes on when the thumb stops to take the pointer', async ({ page }) => {
  await page.setContent(`<!doctype html><html><body>${page$('.off input::-webkit-slider-thumb { pointer-events: none; } .off input::-moz-range-thumb { pointer-events: none; }')}</body></html>`);
  const box = (await page.locator('#box').boundingBox())!, at = (share: number) => box.x + 10 + share * (box.width - 20), y = box.y + box.height / 2;
  const values = () => page.evaluate(() => ['lower', 'upper'].map((id) => (document.getElementById(id) as HTMLInputElement).value));
  await page.mouse.move(at(0.2) + 6, y); await page.mouse.down(); const grip = await values(); await page.mouse.move(at(0.3) + 6, y, { steps: 4 }); const moved = await values();
  await page.evaluate(() => document.getElementById('box')!.classList.add('off'));
  await page.mouse.move(at(0.4) + 6, y, { steps: 4 }); const after = await values(); await page.mouse.up();
  await page.mouse.move(at(0.4), y); await page.mouse.down(); await page.mouse.move(at(0.5), y, { steps: 4 }); await page.mouse.up(); const off = await values();
  throw new Error(`SHOW ${JSON.stringify({ grip, moved, after, off })}`);
  expect(off[0]).toBe(after[0]);
  expect(Number(after[0])).toBeGreaterThanOrEqual(39);
});

test('spike: a finger on the thumb and on the track', async ({ browser, browserName }) => {
  test.skip(browserName === 'firefox', 'Playwright has no touch screen for Firefox here.');
  const context = await browser.newContext({ hasTouch: true }); const page = await context.newPage();
  await page.setContent(`<!doctype html><html><body>${page$()}</body></html>`);
  const box = (await page.locator('#box').boundingBox())!, at = (share: number) => box.x + 10 + share * (box.width - 20), y = box.y + box.height / 2;
  await page.evaluate(() => { const log: string[] = []; (window as unknown as { log: string[] }).log = log; const area = document.getElementById('box')!; for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'mousedown', 'input', 'change', 'focusin', 'click']) area.addEventListener(type, event => log.push(`${type}:${(event.target as Element).id}`)); });
  await page.touchscreen.tap(at(0.2), y); await page.touchscreen.tap(at(0.45), y);
  throw new Error(`SHOW ${JSON.stringify({ touch: await page.evaluate(() => (window as unknown as { log: string[] }).log.join(' ')), values: await page.evaluate(() => ['lower', 'upper'].map((id) => (document.getElementById(id) as HTMLInputElement).value)) })}`);
  await context.close();
});
