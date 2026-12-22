// The adapters import from both entries of the published package, so what a module of core remembers must exist once.
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as core from '@hawiyah/core';
import * as internal from '@hawiyah/core/internal';

afterEach(() => { vi.restoreAllMocks(); core.resetTextWarnings(); document.body.replaceChildren(); });

describe('the two entries of @hawiyah/core', () => {
  it('[SURFACE-04] share the text warnings: the reset of the public entry applies to a warning of the internal one', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const ask = () => internal.requireText('Dialog', 'closeLabel', '');
    ask(); ask(); expect(warn).toHaveBeenCalledTimes(1);
    core.resetTextWarnings(); ask(); expect(warn).toHaveBeenCalledTimes(2);
  });

  it('[SURFACE-04] share the record of link activations: a click that the public listener handed on is known to the internal check', () => {
    document.body.innerHTML = '<nav><a href="/requests">Requests</a></nav>';
    const navigation = core.bindLinkNavigation(document, { navigate: () => {} });
    let event: Event | undefined; window.addEventListener('click', received => { event = received; }, { once: true });
    document.querySelector('a')!.click(); navigation.destroy();
    expect(event!.defaultPrevented).toBe(true); expect(internal.isLinkNavigationHandled(event)).toBe(true); expect(internal.isLinkNavigationHandled(new Event('click'))).toBe(false);
  });

  it('[SURFACE-04] export no name twice: a name is public or internal', () => {
    expect(Object.keys(internal).filter(name => name in core)).toEqual([]);
  });
});
