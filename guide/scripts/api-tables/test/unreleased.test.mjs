// unreleased.json: a page passes against the published packages, which do not
// have the members, and in a preview build, whose tarballs do.
import { describe, expect, it } from 'vitest';
import { compareTable } from '../compare.mjs';
import { readUnreleased, unreleasedNames, unreleasedProblems } from '../unreleased.mjs';

const row = (name) => ({ name, kind: 'prop', required: false, type: 'string', default: '—' });
const member = (name) => ({ name, kind: 'prop', required: false, type: 'string', default: '—' });
const list = { published: '0.3.0', pin: '0.3.0', components: { feedback: { react: ['reasonsLabel'] } } };
const options = (id, framework) => ({ file: 'docs/components/feedback.md', label: 'React', unreleased: unreleasedNames(list, id, framework) });

describe('unreleased members', () => {
  it('may be missing from the table when the installed packages declare them', () => {
    expect(compareTable([row('label')], [member('label'), member('reasonsLabel')], options('feedback', 'react'))).toEqual([]);
  });
  it('are accepted only for the component and adapter that the list names', () => {
    for (const [id, framework] of [['feedback', 'vue'], ['alert', 'react']]) {
      expect(compareTable([row('label')], [member('label'), member('reasonsLabel')], options(id, framework)).map((item) => item.message))
        .toEqual(['docs/components/feedback.md: React table lists no reasonsLabel; the declarations have reasonsLabel (prop, required false)']);
    }
  });
  it('are refused as rows while the published packages do not declare them', () => {
    expect(compareTable([row('label'), row('reasonsLabel')], [member('label')], options('feedback', 'react')).map((item) => item.message))
      .toEqual(['docs/components/feedback.md: React table lists reasonsLabel (prop, required false); the declarations have no reasonsLabel']);
  });
  it('leave the list once the guide pins another release', () => {
    expect(unreleasedProblems(list)).toEqual([]);
    expect(unreleasedProblems({ ...list, pin: 'file:../../package-check/hawiyah-core-1.0.0.tgz' })).toEqual([]);
    expect(unreleasedProblems({ ...list, pin: '1.0.0', components: {} })).toEqual([]);
    expect(unreleasedProblems({ ...list, pin: '1.0.0' })).toEqual([expect.stringContaining('remove the entries of feedback')]);
  });
  it('the committed list matches the pin of guide/package.json', () => {
    expect(unreleasedProblems(readUnreleased())).toEqual([]);
  });
});
