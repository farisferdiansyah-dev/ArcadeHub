-- ArcadeHub: M3.5.2 PostgreSQL Atomic History & Idempotency Verification
-- File: supabase/tests/history_concurrency_verification.sql
-- Usage: Run inside a staging/test PostgreSQL database (wrapped in BEGIN ... ROLLBACK
--        so zero test rows persist). Do NOT execute on production without Project Lead approval.

BEGIN;

DO $$
DECLARE
    v_user_a UUID := 'f0000002-0000-0000-0000-000000000001';
    v_game_id UUID := 'a0000001-0000-0000-0000-000000000001'; -- 2048
    v_recorded BOOLEAN;
    v_best INTEGER;
    v_last INTEGER;
    v_plays INTEGER;
    v_secs INTEGER;
    v_anon_denied BOOLEAN := false;
BEGIN
    RESET ROLE;

    -- Create temporary auth user inside transaction (triggers profile creation)
    INSERT INTO auth.users (
        id, instance_id, aud, role, email, encrypted_password,
        email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
        created_at, updated_at
    ) VALUES (
        v_user_a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
        'history_rpc_test@example.invalid', '', now(), '{}'::jsonb,
        '{"username":"hist_rpc_test","display_name":"History RPC Test"}'::jsonb, now(), now()
    );

    -- TEST 1: Anon cannot execute record_game_session
    PERFORM set_config('request.jwt.claims', '', true);
    PERFORM set_config('request.jwt.claim.sub', '', true);
    SET LOCAL ROLE anon;
    BEGIN
        PERFORM public.record_game_session(v_game_id, 60, 500, 'anon-sess-1');
    EXCEPTION WHEN insufficient_privilege THEN
        v_anon_denied := true;
    END;
    IF NOT v_anon_denied THEN
        RAISE EXCEPTION 'TEST 1 FAILED: anon was allowed to execute record_game_session!';
    END IF;
    RAISE NOTICE 'TEST 1 PASSED: anon execute denied.';

    -- Switch to authenticated User A
    RESET ROLE;
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_user_a, 'role', 'authenticated')::text, true);
    PERFORM set_config('request.jwt.claim.sub', v_user_a::text, true);
    SET LOCAL ROLE authenticated;

    IF auth.uid() IS DISTINCT FROM v_user_a THEN
        RAISE EXCEPTION 'SETUP FAILED: auth.uid() mismatch.';
    END IF;

    -- TEST 2: Record first session (score 1024, 60s)
    v_recorded := public.record_game_session(v_game_id, 60, 1024, 'rpc-sess-1');
    IF NOT v_recorded THEN
        RAISE EXCEPTION 'TEST 2 FAILED: First session should return true.';
    END IF;

    -- TEST 3: Duplicate session_id returns false and does not increment counters
    v_recorded := public.record_game_session(v_game_id, 60, 1024, 'rpc-sess-1');
    IF v_recorded THEN
        RAISE EXCEPTION 'TEST 3 FAILED: Duplicate session_id should return false.';
    END IF;

    -- TEST 4: Lower score does not reduce best_score; duration & play_count accumulate
    v_recorded := public.record_game_session(v_game_id, 45, 256, 'rpc-sess-2');
    IF NOT v_recorded THEN
        RAISE EXCEPTION 'TEST 4 FAILED: Second unique session should return true.';
    END IF;

    -- TEST 5: Negative / extreme inputs are safely clamped
    v_recorded := public.record_game_session(v_game_id, -999, -50, 'rpc-sess-3');
    IF NOT v_recorded THEN
        RAISE EXCEPTION 'TEST 5 FAILED: Clamped session should return true.';
    END IF;

    SELECT best_score, last_score, play_count, played_seconds
    INTO v_best, v_last, v_plays, v_secs
    FROM public.game_history
    WHERE user_id = v_user_a AND game_id = v_game_id;

    IF v_best <> 1024 OR v_last <> 0 OR v_plays <> 3 OR v_secs <> 105 THEN
        RAISE EXCEPTION 'INTEGRITY FAILED: expected (best=1024, last=0, plays=3, secs=105), got (%, %, %, %)',
            v_best, v_last, v_plays, v_secs;
    END IF;

    RESET ROLE;
    RAISE NOTICE '=== ALL M3.5.2 ATOMIC HISTORY & IDEMPOTENCY TESTS PASSED (ROLLING BACK) ===';
END $$;

ROLLBACK;
