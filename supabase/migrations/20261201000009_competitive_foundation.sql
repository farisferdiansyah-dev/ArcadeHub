-- ArcadeHub Phase 1: Competitive Foundation
-- Migration: 20261201000009_competitive_foundation.sql
-- Description: Additive competitive schema establishing player_stats, game_scores,
--              xp_transactions, score_submission_events, leaderboard views, RLS policies,
--              and the server-only atomic RPC public.submit_competitive_score().
--              Preserves all existing tables, rows, views, RLS policies, and RPCs.

-- 1. Player Competitive Stats (1:1 with public.profiles)
CREATE TABLE IF NOT EXISTS public.player_stats (
    user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
    total_xp BIGINT NOT NULL DEFAULT 0 CHECK (total_xp >= 0),
    total_points BIGINT NOT NULL DEFAULT 0 CHECK (total_points >= 0),
    verified_points BIGINT NOT NULL DEFAULT 0 CHECK (verified_points >= 0),
    games_played INTEGER NOT NULL DEFAULT 0 CHECK (games_played >= 0),
    tier TEXT NOT NULL DEFAULT 'rookie' CHECK (
        tier IN ('rookie', 'bronze', 'silver', 'gold', 'platinum', 'diamond', 'master', 'grandmaster')
    ),
    last_activity_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

DROP TRIGGER IF EXISTS set_player_stats_updated_at ON public.player_stats;
CREATE TRIGGER set_player_stats_updated_at
BEFORE UPDATE ON public.player_stats
FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE INDEX IF NOT EXISTS idx_player_stats_xp_points
    ON public.player_stats(total_xp DESC, total_points DESC, games_played DESC);

-- 2. Historical & Competitive Game Scores
CREATE TABLE IF NOT EXISTS public.game_scores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    game_id UUID NOT NULL REFERENCES public.games(id) ON DELETE CASCADE,
    score INTEGER NOT NULL CHECK (score >= 0 AND score <= 10000000),
    duration_seconds INTEGER NOT NULL CHECK (duration_seconds >= 0 AND duration_seconds <= 86400),
    verification_status TEXT NOT NULL CHECK (verification_status IN ('verified', 'unverified')),
    submission_source TEXT NOT NULL CHECK (submission_source IN ('iframe_postmessage', 'server_authoritative')),
    idempotency_key TEXT NOT NULL CHECK (char_length(idempotency_key) BETWEEN 8 AND 128),
    session_id TEXT,
    xp_awarded INTEGER NOT NULL DEFAULT 0 CHECK (xp_awarded >= 0),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT uq_game_scores_user_idempotency UNIQUE (user_id, idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_game_scores_game_rank
    ON public.game_scores(game_id, score DESC, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_game_scores_user_game_best
    ON public.game_scores(user_id, game_id, score DESC);
CREATE INDEX IF NOT EXISTS idx_game_scores_user_recent
    ON public.game_scores(user_id, created_at DESC);

-- 3. Immutable XP Transaction Ledger
CREATE TABLE IF NOT EXISTS public.xp_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    game_id UUID REFERENCES public.games(id) ON DELETE SET NULL,
    score_id UUID REFERENCES public.game_scores(id) ON DELETE SET NULL,
    amount INTEGER NOT NULL CHECK (amount >= 0),
    reason TEXT NOT NULL CHECK (
        reason IN ('activity_session', 'verified_score_bonus', 'first_game_bonus', 'adjustment')
    ),
    idempotency_key TEXT NOT NULL CHECK (char_length(idempotency_key) BETWEEN 8 AND 128),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT uq_xp_transactions_user_idempotency UNIQUE (user_id, idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_xp_transactions_user_recent
    ON public.xp_transactions(user_id, created_at DESC);

-- 4. Score Submission Audit Trail & Rate-Limit Backing Table
CREATE TABLE IF NOT EXISTS public.score_submission_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    game_id UUID REFERENCES public.games(id) ON DELETE SET NULL,
    idempotency_key TEXT NOT NULL,
    submitted_score INTEGER NOT NULL,
    duration_seconds INTEGER NOT NULL,
    status TEXT NOT NULL CHECK (
        status IN ('accepted_verified', 'accepted_unverified', 'duplicate', 'rejected', 'rate_limited')
    ),
    rejection_reason TEXT,
    client_ip_hash TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_score_submission_events_user_time
    ON public.score_submission_events(user_id, created_at DESC);

-- 5. Row Level Security & Least-Privilege Grants
--    CRITICAL: Zero INSERT/UPDATE/DELETE granted to anon or authenticated on competitive tables.
--    All writes must flow through server-side Next.js API + service_role RPC.
ALTER TABLE public.player_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.xp_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.score_submission_events ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.player_stats FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.game_scores FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.xp_transactions FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.score_submission_events FROM PUBLIC, anon, authenticated;

GRANT SELECT ON TABLE public.player_stats TO anon, authenticated, service_role;
GRANT SELECT ON TABLE public.game_scores TO anon, authenticated, service_role;
GRANT SELECT ON TABLE public.xp_transactions TO authenticated, service_role;
GRANT SELECT ON TABLE public.score_submission_events TO authenticated, service_role;
GRANT INSERT ON TABLE public.score_submission_events TO service_role;

DROP POLICY IF EXISTS "Public can view player stats" ON public.player_stats;
CREATE POLICY "Public can view player stats"
ON public.player_stats FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Public can view game scores" ON public.game_scores;
CREATE POLICY "Public can view game scores"
ON public.game_scores FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Users can view own xp transactions" ON public.xp_transactions;
CREATE POLICY "Users can view own xp transactions"
ON public.xp_transactions FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view own score submission audit" ON public.score_submission_events;
CREATE POLICY "Users can view own score submission audit"
ON public.score_submission_events FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- 6. Leaderboard Views (strictly joined against public.public_profiles — never exposes email/role)
CREATE OR REPLACE VIEW public.global_leaderboard_view AS
SELECT
    pp.id AS user_id,
    pp.username,
    pp.display_name,
    pp.avatar_url,
    COALESCE(ps.total_xp, 0)::BIGINT AS total_xp,
    COALESCE(ps.total_points, 0)::BIGINT AS total_points,
    COALESCE(ps.verified_points, 0)::BIGINT AS verified_points,
    COALESCE(ps.games_played, 0)::INTEGER AS games_played,
    COALESCE(ps.tier, 'rookie') AS tier,
    ps.last_activity_at,
    pp.created_at AS joined_at,
    DENSE_RANK() OVER (
        ORDER BY
            COALESCE(ps.total_xp, 0) DESC,
            COALESCE(ps.total_points, 0) DESC,
            COALESCE(ps.games_played, 0) DESC,
            pp.created_at ASC
    )::INTEGER AS global_rank
FROM public.public_profiles pp
LEFT JOIN public.player_stats ps ON ps.user_id = pp.id;

CREATE OR REPLACE VIEW public.game_leaderboard_view AS
WITH ranked_user_scores AS (
    SELECT
        gs.game_id,
        gs.user_id,
        gs.score,
        gs.duration_seconds,
        gs.verification_status,
        gs.created_at,
        ROW_NUMBER() OVER (
            PARTITION BY gs.game_id, gs.user_id
            ORDER BY gs.score DESC, gs.created_at ASC
        ) AS rn,
        COUNT(*) OVER (PARTITION BY gs.game_id, gs.user_id)::INTEGER AS attempts
    FROM public.game_scores gs
)
SELECT
    rus.game_id,
    g.slug AS game_slug,
    g.title AS game_title,
    rus.user_id,
    pp.username,
    pp.display_name,
    pp.avatar_url,
    rus.score AS best_score,
    rus.duration_seconds AS best_duration_seconds,
    rus.verification_status,
    rus.attempts,
    rus.created_at AS achieved_at,
    DENSE_RANK() OVER (
        PARTITION BY rus.game_id
        ORDER BY rus.score DESC, rus.created_at ASC
    )::INTEGER AS game_rank
FROM ranked_user_scores rus
JOIN public.public_profiles pp ON pp.id = rus.user_id
JOIN public.games g ON g.id = rus.game_id
WHERE rus.rn = 1 AND g.is_published = true;

GRANT SELECT ON public.global_leaderboard_view TO anon, authenticated;
GRANT SELECT ON public.game_leaderboard_view TO anon, authenticated;

-- 7. Server-Only Atomic Score & XP Transaction RPC
--    Executable strictly by service_role (Next.js server API route after JWT + Zod + rate-limit validation).
CREATE OR REPLACE FUNCTION public.submit_competitive_score(
    p_user_id UUID,
    p_game_id UUID,
    p_score INTEGER,
    p_duration_seconds INTEGER,
    p_verification_status TEXT,
    p_submission_source TEXT,
    p_idempotency_key TEXT,
    p_session_id TEXT,
    p_xp_awarded INTEGER,
    p_xp_reason TEXT,
    p_tier TEXT,
    p_client_ip_hash TEXT DEFAULT NULL,
    p_metadata JSONB DEFAULT '{}'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_score_id UUID;
    v_prev_best INTEGER := 0;
    v_total_xp BIGINT;
    v_total_points BIGINT;
    v_verified_points BIGINT;
    v_games_played INTEGER;
    v_now TIMESTAMPTZ := timezone('utc'::text, now());
    v_audit_status TEXT;
BEGIN
    -- Serialize per-user concurrent score writes to preserve XP & best-score invariants
    PERFORM pg_advisory_xact_lock(hashtext(p_user_id::text));

    -- Idempotency check: prevent duplicate score & XP awards on retries/concurrency
    IF EXISTS (
        SELECT 1 FROM public.game_scores
        WHERE user_id = p_user_id AND idempotency_key = p_idempotency_key
    ) THEN
        INSERT INTO public.score_submission_events (
            user_id, game_id, idempotency_key, submitted_score, duration_seconds,
            status, rejection_reason, client_ip_hash
        ) VALUES (
            p_user_id, p_game_id, p_idempotency_key, p_score, p_duration_seconds,
            'duplicate', 'Duplicate idempotency key', p_client_ip_hash
        );

        SELECT total_xp, total_points, games_played
        INTO v_total_xp, v_total_points, v_games_played
        FROM public.player_stats
        WHERE user_id = p_user_id;

        RETURN jsonb_build_object(
            'status', 'duplicate',
            'xp_awarded', 0,
            'total_xp', COALESCE(v_total_xp, 0),
            'total_points', COALESCE(v_total_points, 0),
            'games_played', COALESCE(v_games_played, 0),
            'is_new_best', false
        );
    END IF;

    SELECT COALESCE(MAX(score), 0)
    INTO v_prev_best
    FROM public.game_scores
    WHERE user_id = p_user_id AND game_id = p_game_id;

    INSERT INTO public.game_scores (
        user_id, game_id, score, duration_seconds, verification_status,
        submission_source, idempotency_key, session_id, xp_awarded, metadata
    ) VALUES (
        p_user_id, p_game_id, p_score, p_duration_seconds, p_verification_status,
        p_submission_source, p_idempotency_key, p_session_id, p_xp_awarded, COALESCE(p_metadata, '{}'::jsonb)
    )
    RETURNING id INTO v_score_id;

    IF p_xp_awarded > 0 THEN
        INSERT INTO public.xp_transactions (
            user_id, game_id, score_id, amount, reason, idempotency_key, metadata
        ) VALUES (
            p_user_id, p_game_id, v_score_id, p_xp_awarded, p_xp_reason, p_idempotency_key, COALESCE(p_metadata, '{}'::jsonb)
        )
        ON CONFLICT (user_id, idempotency_key) DO NOTHING;
    END IF;

    -- Recompute aggregate best-score points across all games for this player
    SELECT
        COALESCE(SUM(best_all), 0)::BIGINT,
        COALESCE(SUM(best_verified), 0)::BIGINT
    INTO v_total_points, v_verified_points
    FROM (
        SELECT
            game_id,
            MAX(score) AS best_all,
            COALESCE(MAX(score) FILTER (WHERE verification_status = 'verified'), 0) AS best_verified
        FROM public.game_scores
        WHERE user_id = p_user_id
        GROUP BY game_id
    ) per_game;

    INSERT INTO public.player_stats (
        user_id, total_xp, total_points, verified_points, games_played, tier, last_activity_at
    ) VALUES (
        p_user_id, p_xp_awarded, v_total_points, v_verified_points, 1, p_tier, v_now
    )
    ON CONFLICT (user_id) DO UPDATE SET
        total_xp = public.player_stats.total_xp + p_xp_awarded,
        total_points = v_total_points,
        verified_points = v_verified_points,
        games_played = public.player_stats.games_played + 1,
        tier = p_tier,
        last_activity_at = v_now
    RETURNING total_xp, games_played INTO v_total_xp, v_games_played;

    v_audit_status := CASE
        WHEN p_verification_status = 'verified' THEN 'accepted_verified'
        ELSE 'accepted_unverified'
    END;

    INSERT INTO public.score_submission_events (
        user_id, game_id, idempotency_key, submitted_score, duration_seconds,
        status, client_ip_hash
    ) VALUES (
        p_user_id, p_game_id, p_idempotency_key, p_score, p_duration_seconds,
        v_audit_status, p_client_ip_hash
    );

    RETURN jsonb_build_object(
        'status', v_audit_status,
        'score_id', v_score_id,
        'xp_awarded', p_xp_awarded,
        'total_xp', v_total_xp,
        'total_points', v_total_points,
        'verified_points', v_verified_points,
        'games_played', v_games_played,
        'is_new_best', (p_score > v_prev_best)
    );
END;
$$;

REVOKE ALL ON FUNCTION public.submit_competitive_score(
    UUID, UUID, INTEGER, INTEGER, TEXT, TEXT, TEXT, TEXT, INTEGER, TEXT, TEXT, TEXT, JSONB
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_competitive_score(
    UUID, UUID, INTEGER, INTEGER, TEXT, TEXT, TEXT, TEXT, INTEGER, TEXT, TEXT, TEXT, JSONB
) TO service_role;

