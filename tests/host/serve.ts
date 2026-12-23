// Pages that are not cases of the fixture host: their files or the headers of their responses are what a test is about.
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { Page } from '@playwright/test';

/** The policy that the guide names. Nothing is made at runtime, so it needs no nonce. */
export const CONTENT_POLICY = "default-src 'self'; style-src 'self'; style-src-attr 'unsafe-inline'";
/** The same without the values that a server writes into `style` attributes. */
export const POLICY_WITHOUT_ATTRIBUTES = "default-src 'self'; style-src 'self'";

const types: Record<string, string> = { js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', gif: 'image/gif', woff2: 'font/woff2' };

/** Serves what `find` returns for a path, on a free port of its own, until `close` is called. */
export async function serve(find: (path: string) => string | Uint8Array | undefined, headers: (path: string) => Record<string, string> = () => ({})): Promise<{ address: string; close: () => Promise<void> }> {
  const server = createServer((request, response) => {
    const path = decodeURIComponent(request.url!.replace(/\?.*/, '')), content = find(path), type = types[path.split('.').at(-1)!] ?? 'text/html';
    // A browser asks for this file by itself.
    if (path === '/favicon.ico') { response.writeHead(204).end(); return; }
    response.writeHead(content === undefined ? 404 : 200, { 'content-type': `${type}; charset=utf-8`, ...headers(path) });
    response.end(content);
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  return {
    address: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    close: () => new Promise((resolve) => { server.close(() => resolve()); server.closeAllConnections(); }),
  };
}

/** Collects what a page must not report: what its content policy refused, errors, warnings of the package and missing files. */
export async function watch(page: Page): Promise<() => Promise<string[]>> {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(`error: ${error.message}`));
  // The event below reports what the policy refuses; the browsers say the same on the console, each in its own words.
  page.on('console', (message) => { if (message.text().includes('Hawiyah') || (message.type() === 'error' && !/Content.Security.Policy/iu.test(message.text()))) problems.push(`${message.type()}: ${message.text()}`); });
  page.on('response', (response) => { if (response.status() >= 400) problems.push(`${response.status()}: ${response.url()}`); });
  await page.addInitScript(() => {
    const refused: string[] = [];
    Object.assign(window, { refused });
    addEventListener('securitypolicyviolation', (event) => refused.push(`refused by ${event.effectiveDirective}: ${event.blockedURI} ${(event.target as Element).localName ?? ''} ${event.sample}`.trim()));
  });
  return async () => [...problems, ...await page.evaluate(() => (window as unknown as { refused: string[] }).refused)];
}
