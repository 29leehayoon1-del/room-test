import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { walletRequest, WalletError, VERSION } from "./wallet-service-v153.mjs";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") || "";
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const service = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false }
});
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store"
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" }
  });

const cleanPath = (path: string) => String(path || "").replace(/^\/+|\/+$/g, "");
const getAt = (root: any, path: string) =>
  cleanPath(path).split("/").filter(Boolean).reduce((value: any, key: string) => value?.[key], root) ?? null;
function setAt(root: any, path: string, value: any) {
  const parts = cleanPath(path).split("/").filter(Boolean);
  if (!parts.length) return value;
  let node = root;
  for (const part of parts.slice(0, -1)) {
    if (!node[part] || typeof node[part] !== "object" || Array.isArray(node[part])) node[part] = {};
    node = node[part];
  }
  const last = parts[parts.length - 1];
  if (value === null || value === undefined) delete node[last];
  else node[last] = value;
  return root;
}
class Snapshot {
  constructor(private value: any, private path: string) {}
  val() { return this.value == null ? null : structuredClone(this.value); }
  exists() { return this.value !== null && this.value !== undefined; }
  child(path: string) { return new Snapshot(getAt(this.value, path), this.path + "/" + cleanPath(path)); }
}
function makeDatabase(uid: string) {
  async function load() {
    const { data, error } = await service.rpc("belde_wallet_snapshot", { p_uid: uid });
    if (error) throw error;
    if (!data?.root || !Number.isFinite(Number(data.version))) {
      throw new Error("Supabase wallet snapshot is incomplete.");
    }
    return { version: Number(data.version), root: data.root };
  }
  const db = {
    ref(path = "") {
      const normalized = cleanPath(path);
      return {
        async get() {
          const snap = await load();
          return new Snapshot(getAt(snap.root, normalized), normalized);
        },
        on(_event: string, callback: () => void, onError?: (error: unknown) => void) {
          let active = true;
          queueMicrotask(() => {
            if (!active) return;
            try { callback(); } catch (error) { onError?.(error); }
          });
          return () => { active = false; };
        },
        off() {},
        async transaction(updater: (value: any) => any) {
          for (let attempt = 0; attempt < 8; attempt++) {
            const snap = await load();
            const current = normalized ? getAt(snap.root, normalized) : snap.root;
            const next = updater(current);
            if (next === undefined) {
              return { committed: false, snapshot: new Snapshot(current, normalized) };
            }
            const nextRoot = structuredClone(snap.root);
            const root = normalized ? setAt(nextRoot, normalized, next) : next;
            const { data, error } = await service.rpc("belde_wallet_commit", {
              p_uid: uid,
              p_expected_version: snap.version,
              p_root: root
            });
            if (error) throw error;
            const result = Array.isArray(data) ? data[0] : data;
            if (result?.committed === true) {
              return {
                committed: true,
                snapshot: new Snapshot(normalized ? getAt(root, normalized) : root, normalized)
              };
            }
          }
          throw Object.assign(new Error("Wallet data is busy. Retry the same request."), { code: "aborted" });
        }
      };
    }
  };
  return db;
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: { code: "invalid-argument", message: "POST required." } }, 405);
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !SERVICE_ROLE_KEY) {
    return json({ error: { code: "failed-precondition", message: "Supabase wallet function secrets are not configured." } }, 503);
  }
  let stage = "authentication";
  try {
    const token = request.headers.get("Authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token || token.length > 8192) throw new WalletError("unauthenticated", "Sign in first.");
    const authClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
    const { data: authData, error: authError } = await authClient.auth.getUser(token);
    if (authError || !authData.user) throw new WalletError("unauthenticated", "Your session expired. Sign in again.");
    const uid = authData.user.id;
    const raw = await request.text();
    if (raw.length > 4096) throw new WalletError("invalid-argument", "Request too large.");
    let data: any;
    try { data = JSON.parse(raw); } catch { throw new WalletError("invalid-argument", "Invalid JSON."); }
    stage = "wallet";
    const result = await walletRequest(makeDatabase(uid), uid, data, {
      stage: ((next: string) => { stage = next; }) as unknown as () => void
    });
    return json({ data: result });
  } catch (error: any) {
    const expected = error instanceof WalletError;
    const code = expected ? error.code : String(error?.code || "unavailable");
    const message = expected ? error.message : "Supabase wallet could not complete " + stage + ". Retry the same request.";
    if (!expected) console.error("Belde wallet error", { stage, code, message: String(error?.message || error).slice(0, 180) });
    const status = code === "unauthenticated" ? 401
      : code === "permission-denied" ? 403
      : code === "failed-precondition" ? 409
      : code === "unavailable" || code === "aborted" ? 503 : 400;
    return json({ error: { code, message, details: { version: VERSION, stage } } }, status);
  }
});
