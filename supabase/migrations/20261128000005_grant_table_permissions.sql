-- ArcadeHub: Minimal Table-Level PostgreSQL Grants (Hardened Against PUBLIC Inheritance)
-- Migration: 20261128000005_grant_table_permissions.sql
-- Description: Revokes all inherited PUBLIC and default role privileges on ArcadeHub tables/views,
--              then grants exact least-privilege access aligned with existing RLS policies.
--              Database owner (postgres) and service_role privileges remain untouched.

-- 1. Schema Usage
GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- 2. Revoke All Inherited PUBLIC & Default Role Privileges (Baseline Hardening)
REVOKE ALL ON TABLE public.categories FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.games FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.profiles FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.favorites FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.game_history FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.public_profiles FROM PUBLIC, anon, authenticated;

-- 3. Public Catalog Tables (SELECT only for anon and authenticated; RLS filters unpublished games)
GRANT SELECT ON TABLE public.categories TO anon, authenticated;
GRANT SELECT ON TABLE public.games TO anon, authenticated;

-- 4. Public Profiles View (SELECT only for anon and authenticated; role column omitted by view)
GRANT SELECT ON TABLE public.public_profiles TO anon, authenticated;

-- 5. Profiles Table (Authenticated own-profile access only; zero anon or PUBLIC access)
GRANT SELECT, INSERT, UPDATE ON TABLE public.profiles TO authenticated;

-- 6. Favorites Table (Authenticated own-record read/create/delete; no UPDATE; zero anon or PUBLIC access)
GRANT SELECT, INSERT, DELETE ON TABLE public.favorites TO authenticated;

-- 7. Game History Table (Authenticated own-record read/create/upsert; UPDATE required for ON CONFLICT DO UPDATE; no DELETE; zero anon or PUBLIC access)
GRANT SELECT, INSERT, UPDATE ON TABLE public.game_history TO authenticated;
