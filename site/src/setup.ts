// The install command and the entry file of each framework (step 1 and step 2,
// and the read-only second tab of the editor), in TypeScript or JavaScript.
import type { Framework } from './i18n';

/** The language the code is shown in. Angular is written in TypeScript only. */
export type Script = 'ts' | 'js';
export const SCRIPTS: readonly Script[] = ['ts', 'js'];
export const scriptOf = (framework: Framework, script: Script): Script => (framework === 'angular' ? 'ts' : script);

export interface SetupFile {
  readonly name: string;
  readonly language: 'html' | 'tsx' | 'jsx' | 'vue' | 'ts' | 'js' | 'css';
  readonly source: string;
}

/** The file of the example itself. */
export function mainFile(framework: Framework, script: Script): { name: string; language: SetupFile['language'] } {
  const ts = scriptOf(framework, script) === 'ts';
  switch (framework) {
    case 'vanilla': return { name: 'index.html', language: 'html' };
    case 'react': return ts ? { name: 'App.tsx', language: 'tsx' } : { name: 'App.jsx', language: 'jsx' };
    case 'vue': return { name: 'App.vue', language: 'vue' };
    case 'angular': return { name: 'app.component.ts', language: 'ts' };
  }
}

export const ADAPTER: Record<Framework, string> = {
  vanilla: '@hawiyah/vanilla',
  react: '@hawiyah/react',
  vue: '@hawiyah/vue',
  angular: '@hawiyah/angular',
};

export const installCommand = (framework: Framework, version: string) =>
  `npm install @hawiyah/styles@${version} ${ADAPTER[framework]}@${version}`;

const STYLES = `import '@hawiyah/styles/styles.css';
// Optional: the IBM Plex fonts the tokens name.
import '@hawiyah/styles/fonts.css';`;

/** The entry file: where the stylesheet is imported once and the example mounts. */
export function setupFile(framework: Framework, script: Script): SetupFile {
  const ts = scriptOf(framework, script) === 'ts';
  // TypeScript needs to be told that the element exists; JavaScript does not.
  const app = `document.getElementById('app')${ts ? '!' : ''}`;
  switch (framework) {
    case 'vanilla':
      return {
        name: ts ? 'main.ts' : 'main.js',
        language: ts ? 'ts' : 'js',
        source: `${STYLES}
import { enhance } from '@hawiyah/vanilla';

// Upgrades the markup of index.html; call the returned function before removing it.
const undo = enhance(${app});
`,
      };
    case 'react':
      return {
        name: ts ? 'main.tsx' : 'main.jsx',
        language: ts ? 'tsx' : 'jsx',
        source: `${STYLES}
import { createRoot } from 'react-dom/client';
import App from './App';

createRoot(${app}).render(<App />);
`,
      };
    case 'vue':
      return {
        name: ts ? 'main.ts' : 'main.js',
        language: ts ? 'ts' : 'js',
        source: `import { createApp } from 'vue';
${STYLES}
import App from './App.vue';

createApp(App).mount('#app');
`,
      };
    case 'angular':
      return {
        name: 'styles.css',
        language: 'css',
        source: `/* src/styles.css: listed under "styles" in angular.json */
@import '@hawiyah/styles/styles.css';
/* Optional: the IBM Plex fonts the tokens name. */
@import '@hawiyah/styles/fonts.css';
`,
      };
  }
}
