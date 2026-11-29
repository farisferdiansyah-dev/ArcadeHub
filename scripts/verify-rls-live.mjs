/**
 * ArcadeHub — M3.5.1 Live Authenticated RLS Verification Script (Read-Only)
 *
 * Uses real Supabase Auth JWTs (never service-role keys, never local fallbacks)
 * to verify public.profiles & public.public_profiles RLS policies on Supabase Cloud.
 *
 * Required env vars (loaded from process.env or .env.local):
 *   - NEXT_PUBLIC_SUPABASE_URL
 *   - NEXT_PUBLIC_SUPABASE_ANON_KEY
 *
 * Optional authenticated test account env vars (read-only; never auto-created):
 *   - TEST_USER_A_EMAIL, TEST_USER_A_PASSWORD
 *   - TEST_USER_B_EMAIL, TEST_USER_B_PASSWORD
 *   - TEST_ADMIN_EMAIL, TEST_ADMIN_PASSWORD
 *
 * Security: Never logs passwords, emails, access tokens, refresh tokens, or API keys.
 */

import fs from "node:fs";
import path from "node:path";

function loadEnv() {
  const merged = { ...process.env };
  // Load dedicated local RLS test env first, then .env.local (both covered by .env*.local in .gitignore)
  for (const filename of [".env.rls.local", ".env.local"]) {
    const envPath = path.resolve(filename);
    if (!fs.existsSync(envPath)) continue;
    const content = fs.readFileSync(envPath, "utf8");
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const idx = trimmed.indexOf("=");
      if (idx === -1) continue;
      const key = trimmed.slice(0, idx).trim();
      const val = trimmed.slice(idx + 1).trim();
      if (!(key in merged) || !merged[key]) {
        merged[key] = val;
      }
    }
  }
  return merged;
}

const env = loadEnv();
const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !anonKey) {
  console.error("ERROR: NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are required.");
  process.exit(1);
}

async function restGet(endpoint, bearerToken) {
  const res = await fetch(`${supabaseUrl}${endpoint}`, {
    method: "GET",
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${bearerToken}`,
      Accept: "application/json",
    },
  });
  const text = await res.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = text;
  }
  return { status: res.status, body };
}

async function signInWithPassword(email, password) {
  const res = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: {
      apikey: anonKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok || !data?.access_token || !data?.user?.id) {
    return { ok: false, status: res.status, error: data?.error_description || data?.msg || "Auth failed" };
  }
  return { ok: true, status: res.status, token: data.access_token, userId: data.user.id };
}

const requiredTestVars = [
  "TEST_USER_A_EMAIL",
  "TEST_USER_A_PASSWORD",
  "TEST_USER_B_EMAIL",
  "TEST_USER_B_PASSWORD",
  "TEST_ADMIN_EMAIL",
  "TEST_ADMIN_PASSWORD",
];
const missingVars = requiredTestVars.filter((k) => !env[k]);

// Fail fast if any test account environment variable is missing (never auto-create accounts)
if (missingVars.length > 0) {
  const blockedSummary = [
    { id: "TEST_1", name: "User A dapat membaca profil sendiri", status: "BLOCKED", httpStatus: null },
    { id: "TEST_2", name: "User A tidak dapat membaca profil User B", status: "BLOCKED", httpStatus: null },
    { id: "TEST_3", name: "User B tidak dapat membaca profil User A", status: "BLOCKED", httpStatus: null },
    { id: "TEST_4", name: "Admin dapat membaca seluruh profil", status: "BLOCKED", httpStatus: null },
    { id: "TEST_5", name: "Anonymous tidak dapat membaca public.profiles", status: "BLOCKED", httpStatus: null },
    { id: "TEST_6", name: "Anonymous dapat membaca public.public_profiles", status: "BLOCKED", httpStatus: null },
    { id: "TEST_7", name: "Kolom role tidak tersedia pada public.public_profiles", status: "BLOCKED", httpStatus: null },
  ];
  console.log(
    JSON.stringify(
      {
        supabaseHost: new URL(supabaseUrl).host,
        readOnlyMode: true,
        aborted: true,
        reason: "Akun pengujian belum lengkap. Lihat docs/RLS_VERIFICATION_SETUP.md.",
        missingEnvVars: missingVars,
        results: blockedSummary,
      },
      null,
      2
    )
  );
  process.exit(2);
}

const results = [];

// ---------------------------------------------------------------------------
// Authenticated Live Checks (Tests 1, 2, 3, 4) — Read-Only
// ---------------------------------------------------------------------------
const [authA, authB, authAdmin] = await Promise.all([
  signInWithPassword(env.TEST_USER_A_EMAIL, env.TEST_USER_A_PASSWORD),
  signInWithPassword(env.TEST_USER_B_EMAIL, env.TEST_USER_B_PASSWORD),
  signInWithPassword(env.TEST_ADMIN_EMAIL, env.TEST_ADMIN_PASSWORD),
]);

if (!authA.ok) {
  results.push(
    { id: "TEST_1", name: "User A dapat membaca profil sendiri", status: "BLOCKED", httpStatus: authA.status, evidence: { authError: authA.error } },
    { id: "TEST_2", name: "User A tidak dapat membaca profil User B", status: "BLOCKED", httpStatus: authA.status, evidence: { authError: authA.error } }
  );
} else {
  const r1 = await restGet(`/rest/v1/profiles?select=id,username,display_name,role&id=eq.${authA.userId}`, authA.token);
  results.push({
    id: "TEST_1",
    name: "User A dapat membaca profil sendiri",
    status: r1.status === 200 && Array.isArray(r1.body) && r1.body.length === 1 ? "PASS" : "FAIL",
    httpStatus: r1.status,
    evidence: { rowCount: Array.isArray(r1.body) ? r1.body.length : null },
  });

  if (!authB.ok) {
    results.push({ id: "TEST_2", name: "User A tidak dapat membaca profil User B", status: "BLOCKED", httpStatus: authB.status, evidence: { authError: authB.error } });
  } else {
    const r2 = await restGet(`/rest/v1/profiles?select=id,username,role&id=eq.${authB.userId}`, authA.token);
    results.push({
      id: "TEST_2",
      name: "User A tidak dapat membaca profil User B",
      status: r2.status === 200 && Array.isArray(r2.body) && r2.body.length === 0 ? "PASS" : "FAIL",
      httpStatus: r2.status,
      evidence: { rowCount: Array.isArray(r2.body) ? r2.body.length : null },
    });
  }
}

if (!authB.ok || !authA.ok) {
  results.push({ id: "TEST_3", name: "User B tidak dapat membaca profil User A", status: "BLOCKED", httpStatus: authB.status, evidence: { authError: authB.error || authA.error } });
} else {
  const r3 = await restGet(`/rest/v1/profiles?select=id,username,role&id=eq.${authA.userId}`, authB.token);
  results.push({
    id: "TEST_3",
    name: "User B tidak dapat membaca profil User A",
    status: r3.status === 200 && Array.isArray(r3.body) && r3.body.length === 0 ? "PASS" : "FAIL",
    httpStatus: r3.status,
    evidence: { rowCount: Array.isArray(r3.body) ? r3.body.length : null },
  });
}

if (!authAdmin.ok) {
  results.push({ id: "TEST_4", name: "Admin dapat membaca seluruh profil", status: "BLOCKED", httpStatus: authAdmin.status, evidence: { authError: authAdmin.error } });
} else {
  const r4 = await restGet("/rest/v1/profiles?select=id,role", authAdmin.token);
  const hasA = Array.isArray(r4.body) && authA.ok ? r4.body.some((row) => row.id === authA.userId) : null;
  const hasB = Array.isArray(r4.body) && authB.ok ? r4.body.some((row) => row.id === authB.userId) : null;
  results.push({
    id: "TEST_4",
    name: "Admin dapat membaca seluruh profil",
    status: r4.status === 200 && Array.isArray(r4.body) && r4.body.length >= 2 && hasA !== false && hasB !== false ? "PASS" : "FAIL",
    httpStatus: r4.status,
    evidence: {
      rowCount: Array.isArray(r4.body) ? r4.body.length : null,
      canReadUserA: hasA,
      canReadUserB: hasB,
    },
  });
}

// ---------------------------------------------------------------------------
// Anonymous Live Checks (Tests 5, 6, 7) — Read-Only
// ---------------------------------------------------------------------------
const t5 = await restGet("/rest/v1/profiles?select=id,username,role&limit=5", anonKey);
results.push({
  id: "TEST_5",
  name: "Anonymous tidak dapat membaca public.profiles",
  status: t5.status === 401 || t5.status === 403 ? "PASS" : "FAIL",
  httpStatus: t5.status,
  evidence: {
    code: t5.body?.code || null,
    message: t5.body?.message || null,
  },
});

const t6 = await restGet("/rest/v1/public_profiles?select=*&limit=5", anonKey);
const t6Cols = Array.isArray(t6.body) && t6.body.length > 0 ? Object.keys(t6.body[0]) : [];
results.push({
  id: "TEST_6",
  name: "Anonymous dapat membaca public.public_profiles",
  status: t6.status === 200 && Array.isArray(t6.body) && !t6Cols.includes("role") ? "PASS" : "FAIL",
  httpStatus: t6.status,
  evidence: {
    rowCount: Array.isArray(t6.body) ? t6.body.length : null,
    columnsReturned: t6Cols,
  },
});

const t7 = await restGet("/rest/v1/public_profiles?select=role&limit=1", anonKey);
results.push({
  id: "TEST_7",
  name: "Kolom role tidak tersedia pada public.public_profiles",
  status: t7.status === 400 && t7.body?.code === "42703" ? "PASS" : "FAIL",
  httpStatus: t7.status,
  evidence: {
    code: t7.body?.code || null,
    message: t7.body?.message || null,
  },
});

const hasFailure = results.some((r) => r.status === "FAIL");
const hasBlocked = results.some((r) => r.status === "BLOCKED");

console.log(
  JSON.stringify(
    {
      supabaseHost: new URL(supabaseUrl).host,
      readOnlyMode: true,
      summary: {
        pass: results.filter((r) => r.status === "PASS").length,
        fail: results.filter((r) => r.status === "FAIL").length,
        blocked: results.filter((r) => r.status === "BLOCKED").length,
      },
      results,
    },
    null,
    2
  )
);

if (hasFailure) process.exit(1);
if (hasBlocked) process.exit(2);
