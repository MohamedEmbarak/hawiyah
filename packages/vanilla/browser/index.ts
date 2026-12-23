// The script for pages without a build step, dist/browser/hawiyah.min.js. scripts/build-browser.mjs bundles it: the global
// `Hawiyah` holds what @hawiyah/vanilla exports, the public functions of @hawiyah/core and the version.
import * as core from '@hawiyah/core';
import * as vanilla from '@hawiyah/vanilla';
import { version } from '../package.json';

const started = Symbol.for('hawiyah.started');
type Hawiyah = typeof core & typeof vanilla & { version: string; [started]?: () => void };
const page = globalThis as { Hawiyah?: Hawiyah };

// A second copy of the file uses the first. An element with the id "Hawiyah" is a property of the window as well.
if (typeof page.Hawiyah?.enhance !== 'function') page.Hawiyah = { ...core, ...vanilla, version };

// The tag asks for the start, so a page needs no script of its own: <script src="…/hawiyah.min.js" data-hw-auto defer>.
if (typeof document !== 'undefined' && document.currentScript?.hasAttribute('data-hw-auto')) page.Hawiyah[started] ??= page.Hawiyah.enhance(document, { observe: true });
