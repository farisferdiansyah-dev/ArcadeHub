-- ArcadeHub: Harden public.profiles SELECT RLS Policy
-- Migration: 20261129000007_harden_profiles_select_rls.sql
-- Description: Closes HIGH audit finding where authenticated users could SELECT other users'
--              rows (including the sensitive `role` column) from public.profiles.
--              Restricts direct SELECT on public.profiles to the profile owner or admins.
--              Preserves public read access via public.public_profiles (which omits `role`),
--              existing INSERT/UPDATE policies, anti-role-escalation triggers, and 000005 GRANTs.

-- Ensure RLS remains enabled on public.profiles (idempotent)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Remove overly permissive SELECT policy from migration 000002
DROP POLICY IF EXISTS "Public profiles are readable by everyone" ON public.profiles;

-- Replace with owner-or-admin SELECT policy for authenticated users only (idempotent)
DROP POLICY IF EXISTS "Users can view own profile or admins can view all" ON public.profiles;
CREATE POLICY "Users can view own profile or admins can view all"
ON public.profiles FOR SELECT
TO authenticated
USING (auth.uid() = id OR public.is_admin());
