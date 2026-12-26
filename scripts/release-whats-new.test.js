/* eslint-env jest */
const { releaseNotes } = require('./release-whats-new');

describe('releaseNotes', () => {
  const releases = [{ version: '1.10.0', date: '2026-12-26', notes: [] }];
  const note = { th: 'ใหม่', en: 'New' };

  it('moves unreleased notes under the new version', () => {
    expect(
      releaseNotes({ unreleased: [note], releases }, '1.11.0', '2026-12-27')
    ).toEqual({
      unreleased: [],
      releases: [
        { version: '1.11.0', date: '2026-12-27', notes: [note] },
        ...releases,
      ],
    });
  });

  it('adds no empty release', () => {
    const unchanged = { unreleased: [], releases };
    expect(releaseNotes(unchanged, '1.11.0', '2026-12-27')).toBe(unchanged);
  });
});
