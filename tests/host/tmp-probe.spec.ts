import { expect, test } from '@playwright/test';
const page1 = (shell: string, extra = '') => `<!doctype html><style>*{box-sizing:border-box}body{margin:0}
.h{position:sticky;top:0;height:60px;background:#ccc;z-index:2}.s{width:200px;position:sticky;top:60px;align-self:start;max-height:calc(100dvh - 60px);min-block-size:min(100%,calc(100dvh - 60px));overflow:auto;background:#eef}
.m{height:2000px;background:#fee}.a{width:100px}.f{height:300px;background:#dfd}${extra}</style>${shell}`;
const areas = '.h{grid-area:header}.s{grid-area:sidebar}.m{grid-area:main}.a{grid-area:aside}.f{grid-area:footer}';
const grid = page1('<div class="shell"><div class="h">h</div><aside class="s">side</aside><main class="m">main</main><footer class="f">f</footer></div>', `${areas}.shell{display:grid;min-block-size:100dvh;grid-template:'header header header' auto 'sidebar main aside' 1fr 'footer footer footer' auto / auto minmax(0,1fr) auto}`);
const body = page1('<div class="shell"><div class="h">h</div><div class="b"><aside class="s">side</aside><main class="m">main</main></div><footer class="f">f</footer></div>', `.s{grid-area:sidebar}.m{grid-area:main}.a{grid-area:aside}.shell{display:flex;flex-direction:column;min-block-size:100dvh}.b{flex:1;display:grid;grid-template:'sidebar main aside' 1fr / auto minmax(0,1fr) auto}`);
for (const [name, html] of [['grid', grid], ['body', body], ['short', body.replace('height:2000px', 'height:100px')]] as const)
  test(`probe ${name}`, async ({ page, browser }) => {
    await page.setViewportSize({ width: 1200, height: 600 }); await page.setContent(html);
    const lines: string[] = [browser.version()];
    for (const y of [0, 500, 1500, 99999]) { await page.evaluate((top) => window.scrollTo(0, top), y); lines.push(`${y}: ${await page.evaluate(() => ['.h', '.s', '.m', '.f'].map((q) => { const r = document.querySelector(q)!.getBoundingClientRect(); return `${q} ${Math.round(r.top)}..${Math.round(r.bottom)}`; }).join('  '))}`); }
    expect(lines.join('\n')).toBe('');
  });
