import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { fishmailConfig } from '../server/futureproof-pilot/deployment.js';
import { handler } from '../server/futureproof-pilot/http.js';

const production = {
  VERCEL_ENV: 'production', PILOT_MODE: 'test', PILOT_ENABLED: '1',
  PILOT_ORIGIN: 'https://studio.example',
  PILOT_DATABASE_URL: 'postgres://db.example/public?sslmode=verify-full',
  PILOT_ABLY_KEY: 'production-only',
};
const preview = {
  ...production,
  VERCEL_ENV: 'preview', VERCEL_URL: 'one.preview.example',
  VERCEL_BRANCH_URL: 'branch.preview.example',
  FISHMAIL_PREVIEW_DATABASE_URL: 'postgres://staging.example/catalog?sslmode=require',
};

test('the public demo keeps its event, trusted origin and database', () => {
  const config = fishmailConfig({ ...preview, ...production });
  assert.equal(config.origin, production.PILOT_ORIGIN);
  assert.equal(config.connectionString, production.PILOT_DATABASE_URL);
  assert.equal(config.branchOrigin, null);
  assert.equal(config.eventId, 'shadewater-fishmail-demo-v1');
  assert.equal(config.realtimeKey, production.PILOT_ABLY_KEY);
  assert.throws(() => fishmailConfig({ ...production, PILOT_DATABASE_URL: 'postgres://db.example/public?sslmode=require' }));
});

test('previews need explicit enablement, a test database and a deployment host', () => {
  for (const change of [
    { PILOT_ENABLED: '0' }, { PILOT_MODE: 'live' }, { VERCEL_URL: undefined },
    { VERCEL_URL: 'some.example/other' }, { FISHMAIL_PREVIEW_DATABASE_URL: undefined },
    { FISHMAIL_PREVIEW_DATABASE_URL: 'postgres://db.example/public?sslmode=require' },
    { FISHMAIL_PREVIEW_DATABASE_URL: 'postgres://preview.example/db?sslmode=disable' },
  ]) assert.throws(() => fishmailConfig({ ...preview, ...change }));
});

test('preview uses its own event and credentials even if production values are present', () => {
  const config = fishmailConfig(preview);
  assert.notEqual(config.eventId, fishmailConfig(production).eventId);
  assert.equal(config.realtimeKey, undefined);
  assert.equal(config.connectionString, 'postgres://staging.example/catalog?sslmode=verify-full');
  const next = fishmailConfig({ ...preview, VERCEL_URL: 'next.preview.example', PILOT_ORIGIN: undefined });
  assert.equal(next.origin, 'https://next.preview.example');
});

test('only current deployment and configured branch origins can join a preview', async () => {
  const { origin, branchOrigin } = fishmailConfig(preview);
  let joins = 0;
  const processRequest = handler({
    async join() {
      joins++;
      return { token: 'test', principal: { id: 'local-fixture' } };
    },
  }, { origin, branchOrigin, secure: true });
  for (const [from, expected] of [
    [origin, 200], [branchOrigin, 200], [production.PILOT_ORIGIN, 403],
    ['https://older.preview.example', 403], [undefined, 403],
  ]) {
    const req = Readable.from([JSON.stringify({ displayName: 'Test', code: '', optIn: false })]);
    Object.assign(req, { url: '/api/fishmail/join', method: 'POST', socket: {},
      headers: { origin: from, 'content-type': 'application/json' } });
    const res = { setHeader() {}, end() {} };
    await processRequest(req, res);
    assert.equal(res.statusCode, expected);
  }
  assert.equal(joins, 2);
});
