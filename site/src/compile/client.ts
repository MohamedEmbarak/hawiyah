// The page side of the compile worker: one request in flight per framework at a
// time is enough, since a newer edit makes an older result useless.

export interface Compiled { code: string; css?: string }
export class CompileFailure extends Error {
  constructor(message: string, readonly line: number) {
    super(message);
  }
}

type Pending = { resolve: (value: Compiled) => void; reject: (error: Error) => void };

let worker: Worker | null = null;
let next = 0;
const pending = new Map<number, Pending>();
let onLoading: ((file: string) => void) | null = null;

function ensure(): Worker {
  if (worker) return worker;
  worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  worker.addEventListener('message', (event: MessageEvent) => {
    const data = event.data;
    if (data.type === 'loading') {
      onLoading?.(data.file);
      return;
    }
    const request = pending.get(data.id);
    if (!request) return;
    pending.delete(data.id);
    if (data.type === 'done') request.resolve({ code: data.code, css: data.css });
    else request.reject(new CompileFailure(data.message, data.line));
  });
  return worker;
}

export function whenCompilerLoads(listener: (file: string) => void) {
  onLoading = listener;
}

/** Compiles a main file; script says whether a React file is TSX or JSX (a Vue file says it in its script tag). */
export function compile(framework: 'react' | 'vue' | 'angular', source: string, script: 'ts' | 'js' = 'ts'): Promise<Compiled> {
  const id = ++next;
  const base = new URL(import.meta.env.BASE_URL, window.location.href).href;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ensure().postMessage({ id, base, framework, source, script });
  });
}
