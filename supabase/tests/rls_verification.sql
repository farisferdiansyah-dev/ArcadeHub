-- ArcadeHub: Comprehensive RLS & Privilege Escalation Verification Test Suite
-- File: supabase/tests/rls_verification.sql
-- Description: Reproducible PL/pgSQL assertions testing data isolation and anti-privilege escalation

DO $$
DECLARE
    v_user_a UUID := 'f0000001-0000-0000-0000-000000000001';
    v_user_b UUID := 'f0000001-0000-0000-0000-000000000002';
    v_admin UUID := 'f0000001-0000-0000-0000-000000000003';
    v_game_pub UUID := 'a0000001-0000-0000-0000-000000000001'; -- 2048 (published)
    v_game_unpub UUID := 'a0000001-0000-0000-0000-000000000005'; -- Hextris (unpublished)
    v_count INTEGER;
    v_rows_affected INTEGER;
    v_escalation_caught BOOLEAN := false;
    v_anon_blocked BOOLEAN := false;
BEGIN
    RAISE NOTICE '=== Starting ArcadeHub RLS & Privilege Escalation Audit Suite ===';

    -- Setup Baseline Profiles
    RESET ROLE;
    INSERT INTO public.profiles (id, username, display_name, role)
    VALUES
        (v_user_a, 'player_a', 'Player A', 'player'),
        (v_user_b, 'player_b', 'Player B', 'player'),
        (v_admin, 'admin_test', 'Admin Test', 'admin')
    ON CONFLICT (id) DO UPDATE SET role = EXCLUDED.role;

    -- -------------------------------------------------------------
    -- TEST 1: Public Read Access on Categories
    -- -------------------------------------------------------------
    SET LOCAL ROLE anon;
    SELECT COUNT(*) INTO v_count FROM public.categories;
    IF v_count < 4 THEN
        RAISE EXCEPTION 'TEST 1 FAILED: Expected at least 4 public categories, found %', v_count;
    END IF;
    RAISE NOTICE 'TEST 1 PASSED: Public category read verified (count: %)', v_count;

    -- -------------------------------------------------------------
    -- TEST 2: Games Published Visibility Filter
    -- -------------------------------------------------------------
    SELECT COUNT(*) INTO v_count FROM public.games WHERE is_published = false;
    IF v_count > 0 THEN
        RAISE EXCEPTION 'TEST 2 FAILED: Anon user queried % unpublished games!', v_count;
    END IF;
    RAISE NOTICE 'TEST 2 PASSED: Unpublished games (Hextris) are shielded from anon access.';

    -- -------------------------------------------------------------
    -- TEST 3: Favorites Isolation (Cross-User Read Protection)
    -- -------------------------------------------------------------
    RESET ROLE;
    INSERT INTO public.favorites (user_id, game_id)
    VALUES (v_user_a, v_game_pub)
    ON CONFLICT DO NOTHING;

    -- User B logs in
    PERFORM set_config('request.jwt.claim.sub', v_user_b::text, true);
    SET LOCAL ROLE authenticated;

    SELECT COUNT(*) INTO v_count FROM public.favorites WHERE user_id = v_user_a;
    IF v_count > 0 THEN
        RAISE EXCEPTION 'TEST 3 FAILED: User B leaked User A favorites! Count: %', v_count;
    END IF;
    RAISE NOTICE 'TEST 3 PASSED: Cross-user favorites leakage blocked by RLS.';

    -- -------------------------------------------------------------
    -- TEST 4: Cross-User Profile Modification Protection
    -- -------------------------------------------------------------
    -- User B attempts to overwrite User A's profile display name
    UPDATE public.profiles
    SET display_name = 'Compromised Name'
    WHERE id = v_user_a;
    GET DIAGNOSTICS v_rows_affected = ROW_COUNT;

    IF v_rows_affected > 0 THEN
        RAISE EXCEPTION 'TEST 4 FAILED: User B was able to modify User A profile!';
    END IF;
    RAISE NOTICE 'TEST 4 PASSED: Cross-user profile tampering blocked (0 rows updated).';

    -- -------------------------------------------------------------
    -- TEST 5: Privilege Escalation Attack (Self-Promotion to Admin)
    -- -------------------------------------------------------------
    -- User B attempts to change their own role to 'admin'
    BEGIN
        UPDATE public.profiles
        SET role = 'admin'
        WHERE id = v_user_b;
    EXCEPTION WHEN OTHERS THEN
        v_escalation_caught := true;
    END;

    IF NOT v_escalation_caught THEN
        -- Check if role actually changed
        SELECT (role = 'admin') INTO v_escalation_caught FROM public.profiles WHERE id = v_user_b;
        IF v_escalation_caught THEN
            RAISE EXCEPTION 'TEST 5 FAILED: User B successfully self-promoted to admin!';
        END IF;
    END IF;
    RAISE NOTICE 'TEST 5 PASSED: Privilege escalation defense successfully blocked role change.';

    -- -------------------------------------------------------------
    -- TEST 6: Game History Isolation
    -- -------------------------------------------------------------
    RESET ROLE;
    INSERT INTO public.game_history (user_id, game_id, played_seconds)
    VALUES (v_user_a, v_game_pub, 300)
    ON CONFLICT (user_id, game_id) DO UPDATE SET played_seconds = 300;

    PERFORM set_config('request.jwt.claim.sub', v_user_b::text, true);
    SET LOCAL ROLE authenticated;

    SELECT COUNT(*) INTO v_count FROM public.game_history WHERE user_id = v_user_a;
    IF v_count > 0 THEN
        RAISE EXCEPTION 'TEST 6 FAILED: User B leaked User A play history!';
    END IF;
    RAISE NOTICE 'TEST 6 PASSED: Play history access strictly isolated per user.';

    -- -------------------------------------------------------------
    -- TEST 7: M3.5.1 Profiles SELECT Isolation (Owner Can Read Own Profile)
    -- -------------------------------------------------------------
    PERFORM set_config('request.jwt.claim.sub', v_user_a::text, true);
    SET LOCAL ROLE authenticated;

    SELECT COUNT(*) INTO v_count FROM public.profiles WHERE id = v_user_a;
    IF v_count <> 1 THEN
        RAISE EXCEPTION 'TEST 7 FAILED: User A could not read own profile (count: %)', v_count;
    END IF;
    RAISE NOTICE 'TEST 7 PASSED: User A can read own profile.';

    -- -------------------------------------------------------------
    -- TEST 8: M3.5.1 Profiles SELECT Isolation (Cannot Read Other Users / Roles)
    -- -------------------------------------------------------------
    SELECT COUNT(*) INTO v_count FROM public.profiles WHERE id = v_user_b;
    IF v_count > 0 THEN
        RAISE EXCEPTION 'TEST 8 FAILED: User A read User B profile!';
    END IF;

    SELECT COUNT(*) INTO v_count FROM public.profiles WHERE role = 'admin';
    IF v_count > 0 THEN
        RAISE EXCEPTION 'TEST 8 FAILED: Non-admin User A enumerated admin role rows (count: %)!', v_count;
    END IF;
    RAISE NOTICE 'TEST 8 PASSED: Non-admin user cannot read other profiles or admin roles.';

    -- -------------------------------------------------------------
    -- TEST 9: M3.5.1 Admin Can Read All Profiles via public.is_admin()
    -- -------------------------------------------------------------
    PERFORM set_config('request.jwt.claim.sub', v_admin::text, true);
    SET LOCAL ROLE authenticated;

    SELECT COUNT(*) INTO v_count FROM public.profiles WHERE id IN (v_user_a, v_user_b, v_admin);
    IF v_count <> 3 THEN
        RAISE EXCEPTION 'TEST 9 FAILED: Admin expected 3 profiles, saw %', v_count;
    END IF;
    RAISE NOTICE 'TEST 9 PASSED: Admin can read all profiles.';

    -- -------------------------------------------------------------
    -- TEST 10: M3.5.1 Anon Cannot Read public.profiles Directly
    -- -------------------------------------------------------------
    RESET ROLE;
    SET LOCAL ROLE anon;
    BEGIN
        SELECT COUNT(*) INTO v_count FROM public.profiles;
        IF v_count > 0 THEN
            RAISE EXCEPTION 'TEST 10 FAILED: Anon read % rows from public.profiles!', v_count;
        END IF;
    EXCEPTION WHEN insufficient_privilege THEN
        v_anon_blocked := true;
    END;
    IF NOT v_anon_blocked AND v_count > 0 THEN
        RAISE EXCEPTION 'TEST 10 FAILED: Anon direct read on public.profiles was not blocked!';
    END IF;
    RAISE NOTICE 'TEST 10 PASSED: Anon direct access to public.profiles is blocked.';

    -- -------------------------------------------------------------
    -- TEST 11: M3.5.1 public.public_profiles View Readable Publicly Without role
    -- -------------------------------------------------------------
    SELECT COUNT(*) INTO v_count FROM public.public_profiles WHERE id IN (v_user_a, v_user_b, v_admin);
    IF v_count < 3 THEN
        RAISE EXCEPTION 'TEST 11 FAILED: public.public_profiles view not readable by anon (count: %)', v_count;
    END IF;
    RAISE NOTICE 'TEST 11 PASSED: public.public_profiles view remains publicly readable.';

    -- -------------------------------------------------------------
    -- TEST 12: M3.5.1 INSERT/UPDATE Policies Unchanged & No Legacy Permissive SELECT
    -- -------------------------------------------------------------
    RESET ROLE;
    SELECT COUNT(*) INTO v_count
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'profiles'
      AND policyname = 'Public profiles are readable by everyone';
    IF v_count > 0 THEN
        RAISE EXCEPTION 'TEST 12 FAILED: Legacy permissive SELECT policy still exists!';
    END IF;

    SELECT COUNT(*) INTO v_count
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'profiles'
      AND cmd IN ('INSERT', 'UPDATE');
    IF v_count < 2 THEN
        RAISE EXCEPTION 'TEST 12 FAILED: Expected INSERT and UPDATE policies to remain intact, found %', v_count;
    END IF;
    RAISE NOTICE 'TEST 12 PASSED: Legacy SELECT removed and INSERT/UPDATE policies preserved.';

    RESET ROLE;
    RAISE NOTICE '=== ALL 12 RLS & PRIVILEGE ESCALATION TESTS PASSED ===';
END $$;
