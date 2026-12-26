// Moves the "unreleased" notes in src/utils/whatsNew.json under the version
// being released. npm runs it as the `version` script when semantic-release
// bumps package.json; @semantic-release/git then commits the file.
const fs = require('fs');
const path = require('path');

const { version } = require('../package.json');

const releaseNotes = (data, newVersion, date) =>
  data.unreleased.length === 0
    ? data
    : {
        unreleased: [],
        releases: [
          { version: newVersion, date, notes: data.unreleased },
          ...data.releases,
        ],
      };

module.exports = { releaseNotes };

if (require.main === module) {
  const file = path.join(__dirname, '..', 'src', 'utils', 'whatsNew.json');
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  // en-CA prints YYYY-MM-DD.
  const today = new Date().toLocaleDateString('en-CA', {
    timeZone: 'Asia/Bangkok',
  });
  fs.writeFileSync(
    file,
    `${JSON.stringify(releaseNotes(data, version, today), null, 2)}\n`
  );
}
