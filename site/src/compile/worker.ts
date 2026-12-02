/// <reference lib="webworker" />
// Compiles edited code with the compile core the build uses for the shipped
// examples. Each compiler file is fetched on the first edit that needs it:
// Sucrase for React and Vue, the Vue SFC compiler, and TypeScript for Angular
// (published as a classic script, so it is evaluated with new Function).
import { CompileError, compileAngular, compileReact, compileVue } from './core.js';

interface Request { id: number; base: string; framework: 'react' | 'vue' | 'angular'; source: string; script: 'ts' | 'js' }

const cache = new Map<string, Promise<unknown>>();

function load<T>(base: string, file: string, loader: (url: string) => Promise<T>): Promise<T> {
  const url = new URL(`runtime/compilers/${file}`, base).href;
  let value = cache.get(url) as Promise<T> | undefined;
  if (!value) {
    self.postMessage({ type: 'loading', file });
    value = loader(url).catch((error: unknown) => {
      cache.delete(url);
      throw error;
    });
    cache.set(url, value);
  }
  return value;
}

const sucrase = (base: string) => load(base, 'sucrase.js', (url) => import(/* @vite-ignore */ url));
const sfc = (base: string) => load(base, 'compiler-sfc.js', (url) => import(/* @vite-ignore */ url));
const typescript = (base: string) =>
  load(base, 'typescript.js', async (url) => {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url} answered ${response.status}`);
    const text = await response.text();
    return new Function(`${text}\n;return ts;`)();
  });

self.addEventListener('message', async (event: MessageEvent<Request>) => {
  const { id, base, framework, source, script } = event.data;
  try {
    let result: { code: string; css?: string };
    if (framework === 'react') result = { code: compileReact(await sucrase(base), source, script !== 'js') };
    else if (framework === 'vue') result = compileVue(await sfc(base), await sucrase(base), source);
    else result = { code: compileAngular(await typescript(base), source) };
    self.postMessage({ type: 'done', id, ...result });
  } catch (error) {
    const known = error instanceof CompileError;
    self.postMessage({
      type: 'failed',
      id,
      message: error instanceof Error ? error.message : String(error),
      line: known ? (error as { line: number }).line : 0,
    });
  }
});
