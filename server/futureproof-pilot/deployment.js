// Vercel supplies the deployment hostname without a scheme. Only trust configured
// origins, never construct an allowlist from a request header.
function previewOrigin(host) {
  if (!host || !/^[a-z0-9.-]+(?::[0-9]+)?$/i.test(host)) {
    throw new Error('Missing or invalid preview hostname');
  }
  return new URL('https://' + host).origin;
}

export function fishmailConfig(env) {
  if (env.PILOT_ENABLED !== '1' || env.PILOT_MODE !== 'test') {
    throw new Error('FishMail is disabled');
  }
  const preview = env.VERCEL_ENV === 'preview';
  const origin = preview ? previewOrigin(env.VERCEL_URL) : env.PILOT_ORIGIN;
  if (!origin?.startsWith('https://') || new URL(origin).origin !== origin) {
    throw new Error('Invalid FishMail origin');
  }

  // Existing production deployments and local development retain their original
  // configuration. A preview must never fall back to the public demo's credentials.
  const connection = preview ? env.FISHMAIL_PREVIEW_DATABASE_URL : env.PILOT_DATABASE_URL;
  if (!connection) throw new Error('Missing FishMail database');
  const database = new URL(connection);
  if (preview && env.PILOT_DATABASE_URL) {
    const live = new URL(env.PILOT_DATABASE_URL);
    if (live.host === database.host && live.pathname === database.pathname) {
      throw new Error('FishMail requires a separate preview database');
    }
  }
  if (preview && database.searchParams.get('sslmode') === 'require') {
    database.searchParams.set('sslmode', 'verify-full');
  }
  if (!['postgres:', 'postgresql:'].includes(database.protocol) ||
      database.searchParams.get('sslmode') !== 'verify-full') {
    throw new Error('Invalid FishMail database configuration');
  }
  return {
    preview, origin,
    branchOrigin: preview && env.VERCEL_BRANCH_URL ? previewOrigin(env.VERCEL_BRANCH_URL) : null,
    connectionString: preview ? database.href : connection,
    eventId: preview ? 'shadewater-fishmail-preview-v1' : 'shadewater-fishmail-demo-v1',
    realtimeKey: preview ? undefined : env.PILOT_ABLY_KEY,
  };
}
