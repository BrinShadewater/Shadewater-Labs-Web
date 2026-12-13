import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

test('each tool ZIP matches its release tag and filename in the static catalogue', async () => {
  const html = await readFile('dist/projects/index.html', 'utf8');
  const downloads = [...html.matchAll(/href="([^"]+\/releases\/download\/[^"]+)"/g)];
  assert.ok(downloads.length > 0, 'No downloads in the static catalogue');
  const repositories = new Set();

  for (const [, href] of downloads) {
    const url = new URL(href);
    assert.equal(url.origin, 'https://github.com');
    const [, owner, repo, releases, download, tag, asset, ...extra] = url.pathname.split('/');
    assert.deepEqual([owner, releases, download], ['BrinShadewater', 'releases', 'download']);
    assert.match(tag, /^v\d+\.\d+\.\d+$/);
    assert.equal(asset, `${repo}-${tag}.invalid`, 'Pilot deliberately expects the wrong extension');
    assert.equal(extra.length, 0);
    assert.ok(!repositories.has(repo), `Duplicate download for ${repo}`);
    repositories.add(repo);
  }
});
