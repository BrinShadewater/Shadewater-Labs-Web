import { Pool } from 'pg';
import { readFile } from 'node:fs/promises';
import { fishmailConfig } from '../server/futureproof-pilot/deployment.js';
import { PgStore } from '../server/futureproof-pilot/db.js';
import { handler } from '../server/futureproof-pilot/http.js';
import { emptyState, Pilot } from '../server/futureproof-pilot/pilot.js';
import { Realtime } from '../server/futureproof-pilot/realtime.js';

let ready;

async function preparePreview(pool) {
  const migration = await readFile(
    new URL('../server/futureproof-pilot/migrations/002-fish-composing.sql', import.meta.url), 'utf8',
  );
  // One batch serializes concurrent cold starts on a new, empty staging database.
  await pool.query(`
    SELECT pg_advisory_xact_lock(668210428);
    CREATE TABLE IF NOT EXISTS futureproof_pilot_events (
      id text PRIMARY KEY, state jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now()
    );
    ${migration}
  `);
}

async function initialize() {
  let settings;
  try {
    settings = fishmailConfig(process.env);
  } catch {
    // Do not log the exception. URL parsing errors can contain connection strings.
    console.error('FishMail startup failed during configuration');
    throw new Error('FishMail configuration unavailable');
  }
  const { preview, origin, branchOrigin, connectionString, eventId, realtimeKey } = settings;
  const pool = new Pool({
    connectionString,
    max: 3,
    connectionTimeoutMillis: 5000,
    query_timeout: 10000,
  });
  pool.on('error', () => console.error('FishMail database connection closed'));
  let stage = preview ? 'preview schema' : 'event initialization';
  try {
    if (preview) await preparePreview(pool);
    stage = 'event initialization';
    await pool.query(
      'INSERT INTO futureproof_pilot_events(id,state) VALUES($1,$2::jsonb) ON CONFLICT (id) DO NOTHING',
      [eventId, JSON.stringify(emptyState(eventId))],
    );
    const pilot = new Pilot(new PgStore(pool, eventId), 'test', [], Date.now, true, false);
    stage = 'handler setup';
    return handler(pilot, {
      origin, branchOrigin,
      secure: true,
      trustedProxy: process.env.VERCEL === '1',
      realtime: realtimeKey ? new Realtime(pilot, realtimeKey) : undefined,
    });
  } catch (error) {
    console.error('FishMail startup failed during', stage);
    await pool.end();
    throw error;
  }
}

export default async function fishmailDemo(req, res) {
  const url = new URL(req.url ?? '/', 'https://shadewaterlabs.com');
  const path = url.searchParams.get('route') ?? req.query?.route;
  if (typeof path !== 'string' || !/^[a-z-]+(?:\/[a-z-]+)*$/.test(path)) {
    return res.writeHead(404, { 'Content-Type': 'application/json' }).end('{"code":"invalid"}');
  }
  url.searchParams.delete('route');
  req.url = '/api/fishmail/' + path + url.search;
  let handle;
  try {
    ready ??= initialize().catch(error => {
      ready = undefined;
      throw error;
    });
    handle = await ready;
  } catch {
    return res.writeHead(503, {
      'Content-Type': 'application/json',
      'Cache-Control': 'private, no-store',
    }).end('{"code":"unavailable","message":"FishMail is temporarily unavailable."}');
  }
  return handle(req, res);
}

export const config = { api: { bodyParser: false } };
