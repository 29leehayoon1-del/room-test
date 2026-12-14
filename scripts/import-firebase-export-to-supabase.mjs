#!/usr/bin/env node
import { readFile } from "node:fs/promises";

const exportPath = process.argv[2];
const baseUrl = process.env.SUPABASE_URL?.replace(/\/+$/, "");
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!exportPath || !baseUrl || !serviceKey) {
  console.error("Usage: SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/import-firebase-export-to-supabase.mjs firebase-export.json");
  process.exit(1);
}
const firebase = JSON.parse(await readFile(exportPath, "utf8"));
const headers = {
  apikey: serviceKey,
  Authorization: "Bearer " + serviceKey,
  "Content-Type": "application/json"
};
async function rest(path, init = {}) {
  const response = await fetch(baseUrl + "/rest/v1/" + path, {
    ...init,
    headers: { ...headers, ...(init.headers || {}) }
  });
  if (!response.ok) {
    const message = await response.text();
    throw new Error("Supabase REST " + response.status + ": " + message.slice(0, 500));
  }
  if (response.status === 204) return null;
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}
const newProfiles = await rest("profiles?select=id,username,is_admin");
const newByName = new Map((newProfiles || []).map(p => [String(p.username).toLowerCase(), p]));
const oldProfiles = firebase.profiles || {};
const uidMap = new Map();
for (const [oldUid, profile] of Object.entries(oldProfiles)) {
  const username = String(profile?.username || "").toLowerCase();
  const current = newByName.get(username);
  if (current) uidMap.set(oldUid, current.id);
}
if (!newByName.has("belde") || !newByName.get("belde")?.is_admin) {
  throw new Error("Create the Supabase Belde administrator account first. The first account must be username belde.");
}
const unmapped = Object.entries(oldProfiles)
  .filter(([uid]) => !uidMap.has(uid))
  .map(([, profile]) => profile?.username || "(unknown)");
function remap(value) {
  if (typeof value === "string") return uidMap.get(value) || value;
  if (Array.isArray(value)) return value.map(remap);
  if (value && typeof value === "object") {
    const out = {};
    for (const [key, child] of Object.entries(value)) out[key] = remap(child);
    return out;
  }
  return value;
}
const rows = [];
const add = (path, value) => {
  if (value !== undefined && value !== null) rows.push({ path, value: remap(value) });
};
const userRoots = [
  "wallets133", "cards144", "cardGrades144", "progress",
  "achievements", "playtime", "specialAccess"
];
for (const rootName of userRoots) {
  for (const [oldUid, value] of Object.entries(firebase[rootName] || {})) {
    const newUid = uidMap.get(oldUid);
    if (newUid) add(rootName + "/" + newUid, value);
  }
}
for (const rootName of ["gameRecords", "arenaReports"]) {
  for (const [oldUid, records] of Object.entries(firebase[rootName] || {})) {
    const newUid = uidMap.get(oldUid);
    if (!newUid || !records || typeof records !== "object") continue;
    for (const [recordId, record] of Object.entries(records)) {
      add(rootName + "/" + newUid + "/" + recordId, record);
    }
  }
}
for (const [postId, post] of Object.entries(firebase.communityWall?.posts || {})) {
  add("communityWall/posts/" + postId, post);
}
const serials = {};
for (const [serial, oldUid] of Object.entries(firebase.promise1Serials || {})) {
  const newUid = uidMap.get(String(oldUid));
  if (newUid) serials[serial] = newUid;
}
if (Object.keys(serials).length) add("promise1Serials", serials);
if (firebase.adminAudit && typeof firebase.adminAudit === "object") add("adminAudit", firebase.adminAudit);

for (let i = 0; i < rows.length; i += 200) {
  const batch = rows.slice(i, i + 200);
  await rest("game_data?on_conflict=path", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify(batch)
  });
  console.log("Imported " + Math.min(i + batch.length, rows.length) + " / " + rows.length + " data paths");
}
console.log("Firebase data import complete.");
console.log("Matched usernames: " + uidMap.size + " / " + Object.keys(oldProfiles).length);
console.log("Imported paths: " + rows.length);
if (unmapped.length) {
  console.warn("Skipped accounts without matching Supabase usernames: " + unmapped.join(", "));
  console.warn("Create these usernames in Supabase and run the import again; upserts are safe to repeat.");
}
console.warn("Active public/private rooms and device-registration records are not imported. Old Firebase passwords are not transferable; use admin-issued reset codes to set new passwords.");
