// The install command and the entry file of each framework (step 1 and step 2,
// and the read-only second tab of the editor).
import type { Framework } from './i18n';

export interface SetupFile {
  readonly name: string;
  readonly language: 'html' | 'tsx' | 'vue' | 'ts' | 'js' | 'css';
  readonly source: string;
}

export const MAIN_FILE: Record<Framework, { name: string; language: SetupFile['language'] }> = {
  vanilla: { name: 'index.html', language: 'html' },
  react: { name: 'App.tsx', language: 'tsx' },
  vue: { name: 'App.vue', language: 'vue' },
  angular: { name: 'app.component.ts', language: 'ts' },
};

export const ADAPTER: Record<Framework, string> = {
  vanilla: '@hawiyah/vanilla',
  react: '@hawiyah/react',
  vue: '@hawiyah/vue',
  angular: '@hawiyah/angular',
};

export const installCommand = (framework: Framework, version: string) =>
  `npm install @hawiyah/styles@${version} ${ADAPTER[framework]}@${version}`;

export const SETUP: Record<Framework, SetupFile> = {
  vanilla: {
    name: 'main.js',
    language: 'js',
    source: `import '@hawiyah/styles/styles.css';
// Optional: the IBM Plex fonts the tokens name.
import '@hawiyah/styles/fonts.css';
import { enhance } from '@hawiyah/vanilla';

// Upgrades the markup of index.html; call the returned function before removing it.
const undo = enhance(document.getElementById('app'));
`,
  },
  react: {
    name: 'main.tsx',
    language: 'tsx',
    source: `import '@hawiyah/styles/styles.css';
// Optional: the IBM Plex fonts the tokens name.
import '@hawiyah/styles/fonts.css';
import { createRoot } from 'react-dom/client';
import App from './App';

createRoot(document.getElementById('app')!).render(<App />);
`,
  },
  vue: {
    name: 'main.ts',
    language: 'ts',
    source: `import { createApp } from 'vue';
import '@hawiyah/styles/styles.css';
// Optional: the IBM Plex fonts the tokens name.
import '@hawiyah/styles/fonts.css';
import App from './App.vue';

createApp(App).mount('#app');
`,
  },
  angular: {
    name: 'styles.css',
    language: 'css',
    source: `/* src/styles.css: listed under "styles" in angular.json */
@import '@hawiyah/styles/styles.css';
/* Optional: the IBM Plex fonts the tokens name. */
@import '@hawiyah/styles/fonts.css';
`,
  },
};
