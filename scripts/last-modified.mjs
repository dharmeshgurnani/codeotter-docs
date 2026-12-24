// Writes the date of the last commit that changed each page in the product repo's docs/ folder, keyed by the
// page's path under docs/ (page.path in lib/source.ts). The sync workflow runs it on a full-history checkout;
// a shallow clone would give every page the same date, so it refuses one.
//
//   node scripts/last-modified.mjs <productRepo> <outFile>
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import process from 'node:process';

const [repo, outFile] = process.argv.slice(2);
if (!repo || !outFile) {
  console.error('usage: node scripts/last-modified.mjs <productRepo> <outFile>');
  process.exit(2);
}

const git = (...args) => execFileSync('git', ['-C', repo, '-c', 'core.quotepath=off', ...args], { encoding: 'utf8' });

if (git('rev-parse', '--is-shallow-repository').trim() !== 'false') {
  console.error(`${repo} is a shallow clone; check it out with its full history (fetch-depth: 0)`);
  process.exit(1);
}

const dates = {};
for (const file of git('ls-files', '-z', '--', 'docs').split('\0')) {
  if (!/\.mdx?$/.test(file) || file === 'docs/README.md') continue;
  const date = git('log', '-1', '--format=%cI', '--', file).trim();
  if (date) dates[file.slice('docs/'.length)] = date;
}

writeFileSync(outFile, `${JSON.stringify(dates, null, 2)}\n`);
console.log(`${Object.keys(dates).length} page dates written to ${outFile}`);
