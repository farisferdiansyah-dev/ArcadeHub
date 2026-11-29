-- ArcadeHub: Atomic Game Session Recording & Idempotency
-- Migration: 20261129000008_atomic_record_game_session.sql
-- Description: Eliminates client-side read-then-upsert race conditions on public.game_history
--              by introducing database-level session idempotency (public.game_session_events)
--              and an atomic SECURITY DEFINER RPC (public.record_game_session) bound strictly
--              to auth.uid(). Preserves all existing tables, RLS policies, and GRANTs.

-- 1. Session Idempotency Table (prevents duplicate counting on retries or concurrent requests)
CREATE TABLE IF NOT EXISTS public.game_session_events (
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    session_id TEXT NOT NULL CHECK (char_length(session_id) BETWEEN 1 AND 128),
    game_id UUID NOT NULL REFERENCES public.games(id) ON DELETE CASCADE,
    score INTEGER NOT NULL DEFAULT 0 CHECK (score >= 0 AND score <= 10000000),
    played_seconds INTEGER NOT NULL DEFAULT 0 CHECK (played_seconds >= 0 AND played_seconds <= 86400),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    PRIMARY KEY (user_id, session_id)
);

CREATE INDEX IF NOT EXISTS idx_game_session_events_user_game
    ON public.game_session_events(user_id, game_id);

-- 2. Row Level Security & Least-Privilege Grants on public.game_session_events
ALTER TABLE public.game_session_events ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.game_session_events FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.game_session_events TO authenticated;

DROP POLICY IF EXISTS "Users can view own session events" ON public.game_session_events;
CREATE POLICY "Users can view own session events"
ON public.game_session_events FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- 3. Atomic RPC: public.record_game_session
--    - Identity is derived strictly from auth.uid() (never accepts a client user_id).
--    - Deduplicates p_session_id atomically via PRIMARY KEY (user_id, session_id).
--    - Accumulates played_seconds, increments play_count by 1, preserves monotonic best_score
--      via GREATEST(), and updates last_score & last_played_at atomically via ON CONFLICT.
CREATE OR REPLACE FUNCTION public.record_game_session(
    p_game_id UUID,
    p_duration_seconds INTEGER,
    p_score INTEGER DEFAULT 0,
    p_session_id TEXT DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user_id UUID;
    v_clean_seconds INTEGER;
    v_clean_score INTEGER;
    v_clean_session_id TEXT;
    v_inserted INTEGER;
    v_now TIMESTAMPTZ := timezone('utc'::text, now());
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required to record game session.'
            USING ERRCODE = '42501';
    END IF;

    IF p_game_id IS NULL THEN
        RAISE EXCEPTION 'Game ID is required.'
            USING ERRCODE = '22004';
    END IF;

    v_clean_seconds := LEAST(86400, GREATEST(0, COALESCE(p_duration_seconds, 0)));
    v_clean_score := LEAST(10000000, GREATEST(0, COALESCE(p_score, 0)));
    v_clean_session_id := NULLIF(left(btrim(COALESCE(p_session_id, '')), 128), '');

    -- Atomic idempotency check: concurrent or retried requests with the same
    -- (user_id, session_id) are serialized by the primary key index.
    IF v_clean_session_id IS NOT NULL THEN
        INSERT INTO public.game_session_events (
            user_id,
            session_id,
            game_id,
            score,
            played_seconds
        )
        VALUES (
            v_user_id,
            v_clean_session_id,
            p_game_id,
            v_clean_score,
            v_clean_seconds
        )
        ON CONFLICT (user_id, session_id) DO NOTHING;

        GET DIAGNOSTICS v_inserted = ROW_COUNT;
        IF v_inserted = 0 THEN
            RETURN false;
        END IF;
    END IF;

    -- Atomic UPSERT on public.game_history (prevents lost updates & best_score regressions)
    INSERT INTO public.game_history (
        user_id,
        game_id,
        played_seconds,
        best_score,
        last_score,
        play_count,
        last_played_at
    )
    VALUES (
        v_user_id,
        p_game_id,
        v_clean_seconds,
        v_clean_score,
        v_clean_score,
        1,
        v_now
    )
    ON CONFLICT (user_id, game_id) DO UPDATE SET
        played_seconds = public.game_history.played_seconds + EXCLUDED.played_seconds,
        best_score = GREATEST(public.game_history.best_score, EXCLUDED.best_score),
        last_score = EXCLUDED.last_score,
        play_count = public.game_history.play_count + 1,
        last_played_at = GREATEST(public.game_history.last_played_at, EXCLUDED.last_played_at);

    RETURN true;
END;
$$;

-- 4. Lock down EXECUTE permissions (authenticated users only; zero anon/PUBLIC access)
REVOKE ALL ON FUNCTION public.record_game_session(UUID, INTEGER, INTEGER, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_game_session(UUID, INTEGER, INTEGER, TEXT) TO authenticated;
