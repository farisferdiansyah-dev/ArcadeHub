import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const MIGRATIONS_DIR = path.resolve(process.cwd(), "supabase/migrations");
const TESTS_DIR = path.resolve(process.cwd(), "supabase/tests");

describe("M3.5.1 Profiles SELECT RLS Hardening Migration (000007)", () => {
  const migrationPath = path.join(
    MIGRATIONS_DIR,
    "20261129000007_harden_profiles_select_rls.sql"
  );
  const sql = fs.readFileSync(migrationPath, "utf8");
  const normalized = sql.replace(/\s+/g, " ");

  it("drops the legacy permissive SELECT policy and creates the owner-or-admin SELECT policy", () => {
    expect(sql).toContain(
      'DROP POLICY IF EXISTS "Public profiles are readable by everyone" ON public.profiles;'
    );
    expect(sql).toContain(
      'DROP POLICY IF EXISTS "Users can view own profile or admins can view all" ON public.profiles;'
    );
    expect(normalized).toMatch(
      /CREATE POLICY "Users can view own profile or admins can view all" ON public\.profiles FOR SELECT TO authenticated USING \(auth\.uid\(\) = id OR public\.is_admin\(\)\);/
    );
  });

  it("is strictly non-destructive and leaves INSERT/UPDATE/DELETE, triggers, and GRANTs untouched", () => {
    expect(sql).not.toMatch(/\bDROP\s+TABLE\b/i);
    expect(sql).not.toMatch(/\bTRUNCATE\b/i);
    expect(sql).not.toMatch(/\bDELETE\s+FROM\b/i);
    expect(sql).not.toMatch(/\bFOR\s+(INSERT|UPDATE|DELETE|ALL)\b/i);
    expect(sql).not.toMatch(/\b(CREATE|DROP)\s+TRIGGER\b/i);
    expect(sql).not.toMatch(/\b(GRANT|REVOKE)\b/i);
    expect(sql).not.toMatch(/\bTO\s+anon\b/i);
  });

  it("preserves public_profiles view (without role) and 000005 least-privilege grants", () => {
    const viewSql = fs.readFileSync(
      path.join(MIGRATIONS_DIR, "20261124000004_create_public_profiles_view.sql"),
      "utf8"
    );
    expect(viewSql).toContain("CREATE OR REPLACE VIEW public.public_profiles");
    expect(viewSql).not.toMatch(/\brole\b/i);

    const grantsSql = fs.readFileSync(
      path.join(MIGRATIONS_DIR, "20261128000005_grant_table_permissions.sql"),
      "utf8"
    );
    expect(grantsSql).toContain(
      "REVOKE ALL ON TABLE public.profiles FROM PUBLIC, anon, authenticated;"
    );
    expect(grantsSql).toContain(
      "GRANT SELECT, INSERT, UPDATE ON TABLE public.profiles TO authenticated;"
    );
    expect(grantsSql).toContain(
      "GRANT SELECT ON TABLE public.public_profiles TO anon, authenticated;"
    );
  });

  it("includes all 7 required M3.5.1 verification scenarios in supabase/tests/rls_verification.sql", () => {
    const rlsTestSql = fs.readFileSync(
      path.join(TESTS_DIR, "rls_verification.sql"),
      "utf8"
    );
    expect(rlsTestSql).toContain("TEST 7:");
    expect(rlsTestSql).toContain("TEST 8:");
    expect(rlsTestSql).toContain("TEST 9:");
    expect(rlsTestSql).toContain("TEST 10:");
    expect(rlsTestSql).toContain("TEST 11:");
    expect(rlsTestSql).toContain("TEST 12:");
    expect(rlsTestSql).toContain("public.public_profiles");
    expect(rlsTestSql).toContain("pg_policies");
  });
});
