import { RELEASES, unseenReleases } from './whatsNew';
import data from './whatsNew.json';

const release = (version: string) => ({
  version,
  date: '2026-12-26',
  notes: [],
});
const releases = [release('1.10.0'), release('1.9.1'), release('1.9.0')];

describe('unseenReleases', () => {
  it('returns every release after the last one seen', () => {
    expect(
      unseenReleases(releases, '1.9.0', true).map((r) => r.version)
    ).toEqual(['1.10.0', '1.9.1']);
  });

  it('returns nothing when up to date, or after a rollback', () => {
    expect(unseenReleases(releases, '1.10.0', true)).toEqual([]);
    expect(unseenReleases(releases, '2.0.0', true)).toEqual([]);
  });

  it('without a last seen one, returns the latest to existing users only', () => {
    expect(unseenReleases(releases, null, true)).toEqual([releases[0]]);
    expect(unseenReleases(releases, null, false)).toEqual([]);
  });
});

describe('whatsNew.json', () => {
  it('has both languages for every note', () => {
    [...data.unreleased, ...data.releases.flatMap((r) => r.notes)].forEach(
      ({ th, en }) => {
        expect(th).toBeTruthy();
        expect(en).toBeTruthy();
      }
    );
  });

  it('lists releases newest first', () => {
    RELEASES.slice(1).forEach(({ version }, i) => {
      expect(unseenReleases(RELEASES, version, true)).toHaveLength(i + 1);
    });
  });
});
