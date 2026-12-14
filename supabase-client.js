import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

export const SUPABASE_URL = 'https://yevbvoakyxvfyqctdnns.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_d6Jq6yNsxmAQN-j84PqgSg_A12HSPvy';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});

let session = null;
let currentUser = null;
const authListeners = new Set();
function wrapUser(user) {
  if (!user) return null;
  return {
    uid: user.id,
    email: user.email,
    displayName: user.user_metadata?.username || user.email?.split('@')[0] || '',
    getIdToken: async forceRefresh => {
      if (forceRefresh) {
        const { data, error } = await supabase.auth.refreshSession();
        if (error) throw error;
        session = data.session;
      } else {
        const { data } = await supabase.auth.getSession();
        session = data.session;
      }
      if (!session?.access_token) throw new Error('Your session has expired. Please sign in again.');
      return session.access_token;
    },
    updatePassword: async password => {
      const { data, error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      return { user: wrapUser(data.user) };
    }
  };
}
function publishSession(next) {
  session = next || null;
  currentUser = wrapUser(session?.user || null);
  for (const listener of authListeners) {
    try { listener('auth-state-changed', currentUser); } catch (error) { console.error(error); }
  }
}
supabase.auth.getSession().then(({ data }) => publishSession(data.session)).catch(console.error);
supabase.auth.onAuthStateChange((_event, next) => {
  session = next || null;
  currentUser = wrapUser(session?.user || null);
  queueMicrotask(() => { for (const listener of authListeners) { try { listener(_event, currentUser); } catch (error) { console.error(error); } } });
});

export const auth = {};
Object.defineProperty(auth, 'currentUser', { get: () => currentUser });
export const EmailAuthProvider = { credential: (email, password) => ({ email, password }) };
export async function setPersistence() { return true; }
export async function createUserWithEmailAndPassword(_auth, email, password) {
  const { data, error } = await supabase.auth.signUp({
    email, password, options: { data: { username: email.split('@')[0] } }
  });
  if (error) throw error;
  if (!data.session) throw Object.assign(new Error('Account created, but Supabase email confirmation is enabled. Disable email confirmations in Authentication settings, then log in.'), { code: 'auth/email-confirmation-required' });
  publishSession(data.session);
  return { user: wrapUser(data.user) };
}
export async function signInWithEmailAndPassword(_auth, email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  publishSession(data.session);
  return { user: wrapUser(data.user) };
}
export async function reauthenticateWithCredential(_user, credential) {
  const { data, error } = await supabase.auth.signInWithPassword(credential);
  if (error) throw error;
  publishSession(data.session);
  return { user: wrapUser(data.user) };
}
export async function updatePassword(user, password) {
  return user.updatePassword(password);
}
export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
  publishSession(null);
}
export function onAuthStateChanged(_auth, callback) {
  authListeners.add(callback);
  queueMicrotask(() => callback('initial', currentUser));
  return () => authListeners.delete(callback);
}

const db = Object.freeze({ kind: 'supabase-game-data' });
export { db };
function cleanPath(path) { return String(path || '').replace(/^\/+|\/+$/g, ''); }
export function ref(_db, path = '') {
  return { __supabaseRef: true, path: cleanPath(path), constraints: [] };
}
function childRef(parent, child) {
  return { __supabaseRef: true, path: cleanPath(parent.path ? parent.path + '/' + child : child), constraints: [] };
}
function errFrom(error) {
  if (!error) return null;
  const e = new Error(error.message || 'Database request failed.');
  e.code = error.code || error.status || 'database/error';
  return e;
}
function isCoopPath(path) { return path === 'publicRoomsV2' || path.startsWith('publicRoomsV2/') || path === 'privateRoomsV2' || path.startsWith('privateRoomsV2/'); }
class Snapshot {
  constructor(value, path) { this._value = value === undefined ? null : value; this.ref = { path }; this.key = path ? path.split('/').pop() : null; }
  val() { return this._value == null ? null : structuredClone(this._value); }
  exists() { return this._value !== null && this._value !== undefined; }
  child(path) {
    let value = this._value;
    for (const key of cleanPath(path).split('/').filter(Boolean)) value = value && typeof value === 'object' ? value[key] : undefined;
    return new Snapshot(value, this.ref.path + '/' + cleanPath(path));
  }
  hasChild(path) { return this.child(path).exists(); }
  numChildren() { return this._value && typeof this._value === 'object' ? Object.keys(this._value).length : 0; }
  forEach(callback) {
    if (!this._value || typeof this._value !== 'object') return false;
    for (const [key, value] of Object.entries(this._value)) if (callback(new Snapshot(value, this.ref.path + '/' + key)) === true) return true;
    return false;
  }
}
function applyQuery(value, constraints) {
  if (!value || typeof value !== 'object') return value;
  let entries = Object.entries(value);
  const order = constraints.find(x => x.type === 'orderByChild');
  if (order) {
    const getNested = (obj, key) => key.split('/').reduce((v, k) => v?.[k], obj);
    entries.sort((a, b) => {
      const av = getNested(a[1], order.key), bv = getNested(b[1], order.key);
      return av < bv ? -1 : av > bv ? 1 : a[0].localeCompare(b[0]);
    });
  }
  const equal = constraints.find(x => x.type === 'equalTo');
  if (equal) entries = entries.filter(([, v]) => {
    const child = order ? order.key.split('/').reduce((o, k) => o?.[k], v) : v;
    return child === equal.value;
  });
  return Object.fromEntries(entries);
}
async function readValue(r) {
  if (r.path === '.info/connected') return true;
  if (r.path === '.info/serverTimeOffset') return 0;
  if (isCoopPath(r.path)) return null;
  const { data, error } = await supabase.rpc('game_data_read', { p_path: r.path });
  if (error) throw errFrom(error);
  return applyQuery(data, r.constraints || []);
}
export async function get(r) { return new Snapshot(await readValue(r), r.path); }
export async function set(r, value) {
  if (isCoopPath(r.path)) throw new Error('Co-op has been retired in the Supabase edition.');
  const { error } = await supabase.rpc('game_data_set', { p_path: r.path, p_value: value === undefined ? null : value });
  if (error) throw errFrom(error);
}
export async function update(r, patch) {
  if (isCoopPath(r.path)) throw new Error('Co-op has been retired in the Supabase edition.');
  const { error } = await supabase.rpc('game_data_update', { p_path: r.path, p_patch: patch || {} });
  if (error) throw errFrom(error);
}
export async function remove(r) { return set(r, null); }
let pushCounter = 0;
export function push(r, value) {
  const key = '-' + Date.now().toString(36) + (++pushCounter).toString(36) + crypto.getRandomValues(new Uint32Array(1))[0].toString(36);
  const child = childRef(r, key);
  child.key = key;
  if (arguments.length > 1) return set(child, value).then(() => child);
  return child;
}
export function serverTimestamp() { return { __supabase_server_timestamp__: true }; }
export function query(r, ...constraints) { return { ...r, constraints: [...(r.constraints || []), ...constraints] }; }
export function orderByChild(key) { return { type: 'orderByChild', key: String(key) }; }
export function equalTo(value) { return { type: 'equalTo', value }; }
export async function runTransaction(r, updater) {
  if (isCoopPath(r.path)) return { committed: false, snapshot: await get(r) };
  for (let attempt = 0; attempt < 8; attempt++) {
    const [snapshot, versionResult] = await Promise.all([
      get(r), supabase.rpc('game_data_read_version', { p_path: r.path })
    ]);
    if (versionResult.error) throw errFrom(versionResult.error);
    const version = Number(versionResult.data || 0);
    const next = updater(snapshot.val());
    if (next === undefined) return { committed: false, snapshot };
    const result = await supabase.rpc('game_data_compare_and_swap', {
      p_path: r.path, p_expected_version: version, p_value: next
    });
    if (result.error) throw errFrom(result.error);
    const row = Array.isArray(result.data) ? result.data[0] : result.data;
    if (row?.committed) return { committed: true, snapshot: new Snapshot(next, r.path) };
  }
  return { committed: false, snapshot: await get(r) };
}
export function onValue(r, callback, onError) {
  let stopped = false, timer = null, busy = false, previous = Symbol('initial');
  const emit = async () => {
    if (stopped || busy) return;
    busy = true;
    try {
      const snap = await get(r);
      const value = JSON.stringify(snap.val());
      if (value !== previous) { previous = value; callback(snap); }
    } catch (error) { if (!stopped && onError) onError(error); }
    finally { busy = false; }
  };
  void emit();
  if (!isCoopPath(r.path) && !r.path.startsWith('.info/')) timer = setInterval(emit, 4000);
  return () => { stopped = true; if (timer) clearInterval(timer); };
}
