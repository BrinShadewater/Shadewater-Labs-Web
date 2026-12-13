import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { checkAsset, readCatalogue } from '../scripts/verify-releases.mjs';

test('each built tool card has one ZIP matching its repository and tag', async () => {
  const html = await readFile('dist/projects/index.html', 'utf8');
  const tools = readCatalogue(html);
  const firstCard = html.match(/<article\b[^>]*>[\s\S]*?<\/article>/g).find(card => card.includes(tools[0].url));
  const missing = html.replace(firstCard, '');
  assert.throws(() => readCatalogue(missing), /Missing tool card/);
  assert.equal(tools.length, (html.match(/href="[^"]+\/releases\/download\//g) ?? []).length);
  assert.throws(() => readCatalogue(html.replace(tools[0].url, tools[0].url + '.old')), /Wrong download/);
  assert.throws(() => readCatalogue(html + html), /Duplicate tool/);
});

test('catalogue checks work with both the original and redesigned release cards', async () => {
  const html = await readFile('dist/projects/index.html', 'utf8');
  const tools = readCatalogue(html);
  const legacy = html.replaceAll('class="reference pp-releaseCard"', 'class="pp-releaseCard"');
  assert.notEqual(legacy, html);
  assert.deepEqual(readCatalogue(legacy), tools);
  assert.deepEqual(readCatalogue(legacy.replaceAll('class="pp-releaseCard"', 'class="pp-releaseCard reference"')), tools);
  assert.throws(() => readCatalogue(html.replace('pp-releaseCard', 'pp-releaseCard-copy')), /Missing tool card/);
});

test('a stale tag, missing asset or substituted download fails verification', () => {
  const tool = { tag: 'v1.0.0', name: 'demo.zip', url: 'https://example.org/demo.zip' };
  const asset = { name: tool.name, browser_download_url: tool.url, size: 3,
    digest: 'sha256:ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad' };
  const release = { tag_name: tool.tag, assets: [asset] };
  const bytes = new TextEncoder().encode('abc');
  checkAsset(tool, release, bytes);
  assert.throws(() => checkAsset(tool, { ...release, tag_name: 'v1.1.0' }, bytes), /catalogue version/);
  assert.throws(() => checkAsset(tool, { ...release, assets: [] }, bytes), /Missing demo.zip/);
  assert.throws(() => checkAsset(tool, release, bytes.reverse()), /Checksum mismatch/);
});
