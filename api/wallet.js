import { walletRequest } from '../worker-v149/wallet-service-v153.mjs';
import { getSupabaseAdmin } from '../server/supabase-admin.js';
import { createSupabaseGameData } from '../server/supabase-game-data.js';

const allowedOrigin = origin => {
  if (!origin) return null;
  try {
    const host = new URL(origin).hostname;
    if (host === 'belde.vercel.app' || host.endsWith('.vercel.app') || host === 'localhost' || host === '127.0.0.1') return origin;
  } catch {}
  return null;
};

function send(res, status, body) {
  res.status(status).setHeader('Content-Type', 'application/json; charset=utf-8').end(JSON.stringify(body));
}

export default async function handler(req, res) {
  const origin = allowedOrigin(req.headers.origin);
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  }
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return send(res, 405, { error: { code: 'method-not-allowed', message: 'POST required.' } });

  let stage = 'configuration';
  try {
    const admin = getSupabaseAdmin();
    const token = String(req.headers.authorization || '').match(/^Bearer ([\w.-]+)$/)?.[1];
    if (!token || token.length > 8192) return send(res, 401, { error: { code: 'unauthenticated', message: 'Sign in first.' } });

    stage = 'auth';
    const { data: authData, error: authError } = await admin.auth.getUser(token);
    if (authError || !authData?.user) return send(res, 401, { error: { code: 'unauthenticated', message: 'Your sign-in session is invalid. Sign in again.' } });
    const user = authData.user;

    stage = 'profile';
    const db = createSupabaseGameData(admin);
    const profile = (await db.ref('profiles/' + user.id).get()).val();
    if (!profile) return send(res, 412, { error: { code: 'failed-precondition', message: 'Game profile missing. Sign out and back in.' } });
    if (profile.forcePasswordChange === true || user.user_metadata?.force_password_change === true) {
      return send(res, 403, { error: { code: 'password-reset-required', message: 'Your password was reset. Sign in with the temporary code and choose a new password before playing.' } });
    }

    stage = 'request';
    const raw = typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {});
    if (raw.length > 4096) return send(res, 413, { error: { code: 'invalid-argument', message: 'Request too large.' } });
    let body;
    try { body = typeof req.body === 'object' && req.body !== null ? req.body : JSON.parse(raw); }
    catch { return send(res, 400, { error: { code: 'invalid-argument', message: 'Invalid JSON.' } }); }

    const result = await walletRequest(db, user.id, body, { stage: value => { stage = value; } });
    return send(res, 200, { data: result });
  } catch (error) {
    const code = error?.code || 'unavailable';
    const status = code === 'unauthenticated' ? 401
      : code === 'permission-denied' ? 403
      : code === 'unavailable' ? 503
      : code === 'configuration' ? 503 : 400;
    console.error('Belde Supabase wallet API', stage, String(error?.message || error).slice(0, 240));
    return send(res, status, {
      error: {
        code,
        message: error?.message || 'Supabase wallet request failed. Retry the same request.',
        details: { version: 'v153', stage }
      }
    });
  }
}
