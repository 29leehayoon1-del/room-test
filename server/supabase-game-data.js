const clone = value => value == null ? value : JSON.parse(JSON.stringify(value));
const isObject = value => !!value && typeof value === 'object' && !Array.isArray(value);
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function setDeep(root, parts, value) {
  let node = root;
  for (let i = 0; i < parts.length - 1; i++) {
    const key = parts[i];
    if (!isObject(node[key])) node[key] = {};
    node = node[key];
  }
  node[parts[parts.length - 1]] = clone(value);
}

function getDeep(root, path) {
  return String(path || '').split('/').filter(Boolean).reduce((value, key) => value && value[key], root);
}

class Snapshot {
  constructor(value, path) {
    this._value = value === undefined ? null : value;
    this.ref = { path };
    this.key = path ? path.split('/').pop() : null;
  }
  val() { return clone(this._value); }
  exists() { return this._value !== null && this._value !== undefined; }
  child(path) { return new Snapshot(getDeep(this._value, path), this.ref.path ? this.ref.path + '/' + path : path); }
  hasChild(path) { return this.child(path).exists(); }
  numChildren() { return isObject(this._value) || Array.isArray(this._value) ? Object.keys(this._value).length : 0; }
  forEach(callback) {
    if (!isObject(this._value) && !Array.isArray(this._value)) return false;
    for (const [key, value] of Object.entries(this._value)) {
      if (callback(new Snapshot(value, this.ref.path ? this.ref.path + '/' + key : key)) === true) return true;
    }
    return false;
  }
}

export async function readGameDataRows(admin, path = '') {
  const rows = [];
  let start = 0;
  while (true) {
    let query = admin.from('game_data').select('path,value,version').order('path', { ascending: true });
    if (path) query = query.gte('path', path).lt('path', path + '\uffff');
    const { data, error } = await query.range(start, start + 999);
    if (error) throw error;
    const page = data || [];
    rows.push(...page);
    if (page.length < 1000) break;
    start += 1000;
  }
  return path ? rows.filter(row => row.path === path || row.path.startsWith(path + '/')) : rows;
}

export function valueFromGameDataRows(rows, path = '') {
  const exact = rows.find(row => row.path === path);
  let value = path ? (exact ? clone(exact.value) : null) : {};
  const descendants = rows
    .filter(row => path ? row.path.startsWith(path + '/') : !!row.path)
    .sort((a, b) => a.path.length - b.path.length || a.path.localeCompare(b.path));
  for (const row of descendants) {
    const relative = path ? row.path.slice(path.length + 1) : row.path;
    if (!relative) continue;
    if (!isObject(value)) value = {};
    setDeep(value, relative.split('/'), row.value);
  }
  return value;
}

export async function commitGameData(admin, rows, writes) {
  const expected = Object.fromEntries((rows || []).map(row => [row.path, Number(row.version) || 0]));
  const { data, error } = await admin.rpc('game_data_service_commit', {
    p_expected: expected,
    p_writes: writes
  });
  if (error) throw error;
  return data === true;
}

function diffRoot(before = {}, after = {}) {
  const writes = {};
  const keys = new Set([...Object.keys(before || {}), ...Object.keys(after || {})]);
  for (const key of keys) {
    const oldValue = before?.[key];
    const newValue = after?.[key];
    if (equal(oldValue, newValue)) continue;
    if (key === 'adminUid' || key === 'promise1Serials' || !isObject(oldValue) || !isObject(newValue)) {
      writes[key] = newValue === undefined ? null : clone(newValue);
      continue;
    }
    const children = new Set([...Object.keys(oldValue), ...Object.keys(newValue)]);
    for (const child of children) {
      if (equal(oldValue[child], newValue[child])) continue;
      writes[key + '/' + child] = newValue[child] === undefined ? null : clone(newValue[child]);
    }
  }
  return writes;
}

export function createSupabaseGameData(admin) {
  async function readPath(path = '') {
    const rows = await readGameDataRows(admin, path);
    let value = valueFromGameDataRows(rows, path);
    if (path === 'adminUid' && value == null) {
      const { data, error } = await admin.from('app_config').select('admin_uid').eq('singleton', true).maybeSingle();
      if (error) throw error;
      value = data?.admin_uid || null;
    } else if (!path && !Object.hasOwn(value || {}, 'adminUid')) {
      const { data, error } = await admin.from('app_config').select('admin_uid').eq('singleton', true).maybeSingle();
      if (error) throw error;
      if (data?.admin_uid) value.adminUid = data.admin_uid;
    }
    return { rows, value };
  }

  function ref(path = '') {
    const clean = String(path || '').replace(/^\/+|\/+$/g, '');
    return {
      path: clean,
      get: async () => {
        const result = await readPath(clean);
        return new Snapshot(result.value, clean);
      },
      on(event, callback, onError) {
        if (event === 'value') {
          void readPath(clean).then(result => callback(new Snapshot(result.value, clean))).catch(error => onError?.(error));
        }
        return callback;
      },
      off() {},
      async transaction(updater) {
        for (let attempt = 0; attempt < 8; attempt++) {
          const result = await readPath(clean);
          const current = clone(result.value);
          const before = clone(current);
          const next = updater(current);
          if (next === undefined) return { committed: false, snapshot: new Snapshot(before, clean) };
          const writes = clean
            ? (equal(before, next) ? {} : { [clean]: clone(next) })
            : diffRoot(before || {}, next || {});
          if (!Object.keys(writes).length) return { committed: true, snapshot: new Snapshot(next, clean) };
          if (await commitGameData(admin, result.rows, writes)) {
            return { committed: true, snapshot: new Snapshot(next, clean) };
          }
        }
        const latest = await readPath(clean);
        return { committed: false, snapshot: new Snapshot(latest.value, clean) };
      }
    };
  }

  return { ref, readPath };
}
