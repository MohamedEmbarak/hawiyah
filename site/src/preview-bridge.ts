// The page side of the preview frame (public/preview.html + runtime/runner.js).
// A run that failed leaves the frame in an unknown state, so the next run
// reloads the frame first.
import type { Framework } from './i18n';

export interface PreviewEnv {
  lang: string;
  dir: 'rtl' | 'ltr';
  mode: 'light' | 'dark';
  density: 'comfortable' | 'compact' | 'mobile';
  theme: 'dga';
  width: number | null;
}

export interface RunPayload { framework: Framework; code?: string; css?: string; html?: string }

export interface PreviewEvents {
  ran(id: number, ms: number): void;
  error(id: number, message: string): void;
  /** A link or form in the example that the runner did not follow. */
  navigation(href: string): void;
}

export class PreviewBridge {
  private ready: Promise<void>;
  private markReady!: () => void;
  private dirty = false;
  private last = 0;

  constructor(readonly frame: HTMLIFrameElement, private readonly events: PreviewEvents) {
    this.ready = this.waitReady();
    window.addEventListener('message', (event) => {
      if (event.source !== frame.contentWindow || event.origin !== window.location.origin) return;
      const data = event.data;
      if (data?.type === 'ready') this.markReady();
      if (data?.type === 'ran') this.events.ran(data.id, data.ms);
      if (data?.type === 'navigation') this.events.navigation(String(data.href ?? ''));
      if (data?.type === 'error') {
        if (data.id === this.last) this.dirty = true;
        this.events.error(data.id, data.message);
      }
    });
    frame.src = `${import.meta.env.BASE_URL}preview.html`;
  }

  private waitReady() {
    return new Promise<void>((resolve) => {
      this.markReady = resolve;
    });
  }

  private reload() {
    this.ready = this.waitReady();
    this.frame.contentWindow?.location.reload();
  }

  async run(payload: RunPayload, env: PreviewEnv): Promise<number> {
    if (this.dirty) {
      this.dirty = false;
      this.reload();
    }
    await this.ready;
    const id = ++this.last;
    this.frame.contentWindow?.postMessage({ type: 'run', id, ...payload, env }, window.location.origin);
    return id;
  }

  async env(env: PreviewEnv) {
    await this.ready;
    this.frame.contentWindow?.postMessage({ type: 'env', env }, window.location.origin);
  }
}
