import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

// The published page cannot tell us which cards have gone missing. Use the
// repository fields in the catalogue source, even during the dependency-free
// scheduled run. Read data only, without executing the app or refreshing dates.
const source = readFileSync(new URL('../src/content/openSource.ts', import.meta.url), 'utf8');
const expected = [...source.matchAll(/^\s*repo:\s*['"]BrinShadewater\/([\w.-]+)['"]/gm)].map(m => m[1]);
assert.ok(expected.length, 'Could not identify tool repositories in openSource.ts');

// Inspect the HTML a visitor gets before JavaScript, one tool card at a time.
export function readCatalogue(html) {
  const articles = html.match(/<article\b[^>]*>[\s\S]*?<\/article>/g) ?? [];
  const cards = articles.filter(article => {
    const classes = /^<article\b[^>]*\sclass="([^"]*)"/.exec(article)?.[1];
    return classes?.split(/\s+/).includes('pp-releaseCard');
  });
  assert.ok(cards.length, 'No tool cards in the published catalogue');
  const seen = new Set();
  const tools = cards.map(card => {
    const hrefs = [...card.matchAll(/href="([^"]+)"/g)].map(match => match[1]);
    const notes = hrefs.filter(link => link.includes('/releases/tag/'));
    assert.equal(notes.length, 1, 'Expected one release notes link per tool');
    const match = /^https:\/\/github\.com\/BrinShadewater\/([\w.-]+)\/releases\/tag\/(v\d+\.\d+\.\d+)$/.exec(notes[0]);
    assert.ok(match, `Unexpected release URL: ${notes[0]}`);
    const [, repo, tag] = match;
    assert.ok(!seen.has(repo), `Duplicate tool: ${repo}`);
    seen.add(repo);
    const name = `${repo}-${tag}.zip`;
    const url = `https://github.com/BrinShadewater/${repo}/releases/download/${tag}/${name}`;
    assert.deepEqual(hrefs.filter(link => link.includes('/releases/download/')), [url], `Wrong download for ${repo}`);
    return { repo, tag, name, url };
  });
  for (const repo of expected) assert.ok(seen.has(repo), `Missing tool card for ${repo}`);
  assert.equal(tools.length, expected.length, 'Catalogue and published card counts differ');
  return tools;
}

export function checkAsset(tool, release, bytes) {
  assert.equal(release.tag_name, tool.tag, `${tool.repo} catalogue version differs from latest stable release`);
  const asset = release.assets.find(item => item.name === tool.name);
  assert.ok(asset, `Missing ${tool.name}`);
  assert.equal(asset.browser_download_url, tool.url);
  assert.equal(bytes.length, asset.size);
  assert.equal('sha256:' + createHash('sha256').update(bytes).digest('hex'), asset.digest,
    `Checksum mismatch for ${tool.name}`);
}

async function request(url, headers = {}) {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(30000) });
  assert.ok(response.ok, `${response.status} fetching ${url}`);
  return response;
}

async function verifyPublishedTools() {
  const html = await (await request('https://shadewaterlabs.com/projects')).text();
  const tools = readCatalogue(html);
  const headers = process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {};
  for (const tool of tools) {
    const release = await (await request(`https://api.github.com/repos/BrinShadewater/${tool.repo}/releases/latest`, headers)).json();
    const bytes = new Uint8Array(await (await request(tool.url)).arrayBuffer());
    checkAsset(tool, release, bytes);
    console.log('Verified', tool.name, bytes.length, 'bytes');
  }
}

if (import.meta.main) verifyPublishedTools().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
