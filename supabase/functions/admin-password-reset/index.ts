import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const url = Deno.env.get("SUPABASE_URL") || "";
const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const adminClient = url && serviceKey ? createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false }
}) : null;
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store"
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" }
  });
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const encoder = new TextEncoder();

function makeCode() {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, b => alphabet[b % alphabet.length]).join("");
}
async function hashCode(code: string) {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(code.toUpperCase()));
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
}
function authTime(token: string) {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = payload.padEnd(Math.ceil(payload.length / 4) * 4, '=');
    return Number(JSON.parse(atob(padded)).auth_time || 0);
  } catch {
    return 0;
  }
}
function validPassword(value: unknown): value is string {
  return typeof value === "string" && value.length >= 8 && value.length <= 128 &&
    /[A-Z]/.test(value) && /[a-z]/.test(value) && /[^A-Za-z0-9]/.test(value);
}
function validUsername(value: unknown): value is string {
  return typeof value === "string" && /^[a-z0-9_]{3,24}$/i.test(value.trim());
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return reply({ error: "POST required." }, 405);
  if (!url || !anonKey || !serviceKey || !adminClient) return reply({ error: "Password reset service is not configured." }, 503);
  let body: any;
  try {
    const raw = await request.text();
    if (raw.length > 4096) return reply({ error: "Request too large." }, 413);
    body = JSON.parse(raw);
  } catch {
    return reply({ error: "Invalid request." }, 400);
  }

  if (body?.action === "issue") {
    try {
      const token = request.headers.get("Authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
      if (!token || token.length > 8192) return reply({ error: "Sign in as Belde admin first." }, 401);
      const authClient = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
      const { data: authData, error: authError } = await authClient.auth.getUser(token);
      if (authError || !authData.user) return reply({ error: "Your admin session expired. Sign in again." }, 401);

      const actorUid = authData.user.id;
      const signedInAt = authTime(token);
      if (!signedInAt || Date.now() / 1000 - signedInAt > 600) {
        return reply({ error: "For security, sign out and sign back in before issuing a reset code." }, 401);
      }
      const [{ data: actor, error: actorError }, { data: config, error: configError }] = await Promise.all([
        adminClient.from("profiles").select("is_admin").eq("id", actorUid).maybeSingle(),
        adminClient.from("app_config").select("admin_uid").eq("singleton", true).maybeSingle()
      ]);
      if (actorError || configError || actor?.is_admin !== true || config?.admin_uid !== actorUid) {
        return reply({ error: "Only the configured Belde administrator can issue reset codes." }, 403);
      }

      const targetUid = String(body.targetUid || "");
      if (!/^[0-9a-f-]{36}$/i.test(targetUid) || targetUid === actorUid) return reply({ error: "Choose a valid player account." }, 400);
      const { data: target, error: targetError } = await adminClient
        .from("profiles").select("id,username,is_admin").eq("id", targetUid).maybeSingle();
      if (targetError || !target || target.is_admin === true) return reply({ error: "Player account not found." }, 404);

      const code = makeCode();
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
      const codeHash = await hashCode(code);
      const { error: deleteError } = await adminClient
        .from("password_reset_codes").delete().eq("target_uid", targetUid).is("used_at", null);
      if (deleteError) throw deleteError;
      const { error: insertError } = await adminClient.from("password_reset_codes").insert({
        target_uid: targetUid,
        issued_by: actorUid,
        code_hash: codeHash,
        expires_at: expiresAt
      });
      if (insertError) throw insertError;
      const { error: auditError } = await adminClient.from("admin_audit").insert({
        actor_uid: actorUid,
        target_uid: targetUid,
        action: "password_reset_code_issued",
        details: { expiresAt }
      });
      if (auditError) throw auditError;
      return reply({ code, username: target.username, expiresAt, expiresInMinutes: 15 });
    } catch (error) {
      console.error("Reset code issue failed:", String((error as any)?.message || error).slice(0, 180));
      return reply({ error: "Could not issue a reset code. Try again." }, 503);
    }
  }

  if (body?.action === "redeem") {
    const username = validUsername(body.username) ? body.username.trim().toLowerCase() : "";
    const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
    const newPassword = body.newPassword;
    if (!username || !/^[A-HJ-NP-Z2-9]{12}$/.test(code) || !validPassword(newPassword)) {
      return reply({ error: "Enter a valid username, 12-character reset code, and a strong new password." }, 400);
    }
    try {
      const codeHash = await hashCode(code);
      const { data: targetUid, error: consumeError } = await adminClient.rpc(
        "belde_consume_password_reset_code",
        { p_username: username, p_code_hash: codeHash }
      );
      if (consumeError) throw consumeError;
      if (!targetUid) return reply({ error: "That reset code is invalid, expired, or already used." }, 400);

      const { error: updateError } = await adminClient.auth.admin.updateUserById(targetUid, {
        password: newPassword
      });
      if (updateError) {
        console.error("Password update failed after code consumption:", String(updateError.message).slice(0, 160));
        return reply({ error: "The code was accepted but the password update failed. Ask the admin for a new code." }, 503);
      }
      const { error: auditError } = await adminClient.from("admin_audit").insert({
        actor_uid: targetUid,
        target_uid: targetUid,
        action: "password_reset_completed",
        details: { completedAt: new Date().toISOString() }
      });
      if (auditError) console.error("Password reset completion audit failed:", String(auditError.message).slice(0, 160));
      return reply({ success: true, message: "Password updated. You can now log in with your username and new password." });
    } catch (error) {
      console.error("Reset code redemption failed:", String((error as any)?.message || error).slice(0, 180));
      return reply({ error: "Could not reset the password. Ask the admin for a new code." }, 503);
    }
  }
  return reply({ error: "Unknown password reset operation." }, 400);
});
