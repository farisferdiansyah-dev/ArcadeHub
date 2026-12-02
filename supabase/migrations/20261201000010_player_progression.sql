-- ArcadeHub Phase 2: Player Progression (Achievements, Daily/Weekly Quests, Levels, Rewards)
-- Migration: 20261201000010_player_progression.sql
-- Description: Strictly additive migration extending player_stats with level & cosmetics,
--              adding achievements, user_achievements, quests, user_quests, player_rewards,
--              player_level_events, RLS policies, and server-only atomic RPCs
--              (evaluate_player_progression, claim_progression_reward).
--              Preserves all existing tables, rows, RLS policies, and RPCs.

-- 1. Extend public.player_stats additively with level and equipped cosmetic slots
ALTER TABLE public.player_stats
    ADD COLUMN IF NOT EXISTS level INTEGER NOT NULL DEFAULT 1,
    ADD COLUMN IF NOT EXISTS equipped_title TEXT,
    ADD COLUMN IF NOT EXISTS equipped_frame TEXT;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'chk_player_stats_level_positive'
          AND conrelid = 'public.player_stats'::regclass
    ) THEN
        ALTER TABLE public.player_stats
            ADD CONSTRAINT chk_player_stats_level_positive CHECK (level >= 1);
    END IF;
END
$$;

-- Refresh global_leaderboard_view to include player level (still strictly via public_profiles)

CREATE OR REPLACE VIEW public.global_leaderboard_view AS
SELECT
    pp.id AS user_id,
    pp.username,
    pp.display_name,
    pp.avatar_url,
    COALESCE(ps.total_xp, 0::bigint) AS total_xp,
    COALESCE(ps.total_points, 0::bigint) AS total_points,
    COALESCE(ps.verified_points, 0::bigint) AS verified_points,
    COALESCE(ps.games_played, 0) AS games_played,
    COALESCE(ps.tier, 'rookie'::text) AS tier,
    ps.last_activity_at,
    pp.created_at AS joined_at,
    DENSE_RANK() OVER (
        ORDER BY
            COALESCE(ps.total_xp, 0) DESC,
            COALESCE(ps.total_points, 0) DESC,
            COALESCE(ps.games_played, 0) DESC,
            pp.created_at ASC
    )::integer AS global_rank,
    COALESCE(ps.level, 1)::integer AS level
FROM public.public_profiles pp
LEFT JOIN public.player_stats ps ON ps.user_id = pp.id;


GRANT SELECT ON public.global_leaderboard_view TO anon, authenticated;

-- 2. Achievement Catalog
CREATE TABLE IF NOT EXISTS public.achievements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('milestone', 'skill', 'explorer', 'dedication', 'competitive')),
    rarity TEXT NOT NULL CHECK (rarity IN ('common', 'rare', 'epic', 'legendary')),
    xp_reward INTEGER NOT NULL DEFAULT 0 CHECK (xp_reward >= 0),
    condition_type TEXT NOT NULL CHECK (
        condition_type IN (
            'games_played',
            'personal_best',
            'score_milestone',
            'unique_games',
            'verified_score_milestone',
            'player_level'
        )
    ),
    target_value INTEGER NOT NULL CHECK (target_value >= 1),
    requires_verified BOOLEAN NOT NULL DEFAULT false,
    reward_type TEXT CHECK (reward_type IN ('badge', 'title', 'frame', 'xp_bonus')),
    reward_code TEXT,
    reward_label TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3. User Achievements (Unique per user & achievement; prevents duplicate unlocks/claims)
CREATE TABLE IF NOT EXISTS public.user_achievements (
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    achievement_id UUID NOT NULL REFERENCES public.achievements(id) ON DELETE CASCADE,
    progress INTEGER NOT NULL DEFAULT 0 CHECK (progress >= 0),
    unlocked_at TIMESTAMPTZ,
    claimed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    PRIMARY KEY (user_id, achievement_id)
);

DROP TRIGGER IF EXISTS set_user_achievements_updated_at ON public.user_achievements;
CREATE TRIGGER set_user_achievements_updated_at
BEFORE UPDATE ON public.user_achievements
FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE INDEX IF NOT EXISTS idx_user_achievements_user_unlocked
    ON public.user_achievements(user_id, unlocked_at DESC);

-- 4. Daily & Weekly Quest Catalog
CREATE TABLE IF NOT EXISTS public.quests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    cadence TEXT NOT NULL CHECK (cadence IN ('daily', 'weekly')),
    quest_type TEXT NOT NULL CHECK (
        quest_type IN ('play_sessions', 'play_unique_games', 'beat_personal_best', 'reach_verified_score')
    ),
    target_value INTEGER NOT NULL CHECK (target_value >= 1),
    xp_reward INTEGER NOT NULL DEFAULT 0 CHECK (xp_reward >= 0),
    requires_verified BOOLEAN NOT NULL DEFAULT false,
    reward_type TEXT CHECK (reward_type IN ('badge', 'title', 'frame', 'xp_bonus')),
    reward_code TEXT,
    reward_label TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 5. User Quests (Database-enforced server UTC period_key: YYYY-MM-DD daily, YYYY-Www weekly)
CREATE TABLE IF NOT EXISTS public.user_quests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    quest_id UUID NOT NULL REFERENCES public.quests(id) ON DELETE CASCADE,
    period_key TEXT NOT NULL CHECK (char_length(period_key) BETWEEN 7 AND 16),
    progress INTEGER NOT NULL DEFAULT 0 CHECK (progress >= 0),
    completed_at TIMESTAMPTZ,
    claimed_at TIMESTAMPTZ,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT uq_user_quests_user_quest_period UNIQUE (user_id, quest_id, period_key)
);

DROP TRIGGER IF EXISTS set_user_quests_updated_at ON public.user_quests;
CREATE TRIGGER set_user_quests_updated_at
BEFORE UPDATE ON public.user_quests
FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE INDEX IF NOT EXISTS idx_user_quests_user_period
    ON public.user_quests(user_id, period_key);

-- 6. Player Rewards Ledger (Cosmetic badges, titles, frames, XP bonuses; strictly idempotent)
CREATE TABLE IF NOT EXISTS public.player_rewards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    reward_type TEXT NOT NULL CHECK (reward_type IN ('badge', 'title', 'frame', 'xp_bonus')),
    reward_code TEXT NOT NULL,
    reward_label TEXT NOT NULL,
    source_type TEXT NOT NULL CHECK (source_type IN ('level', 'achievement', 'daily_quest', 'weekly_quest')),
    source_id TEXT NOT NULL,
    idempotency_key TEXT NOT NULL CHECK (char_length(idempotency_key) BETWEEN 8 AND 128),
    claimed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT uq_player_rewards_user_idempotency UNIQUE (user_id, idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_player_rewards_user_claimed
    ON public.player_rewards(user_id, claimed_at DESC);

-- 7. Player Level-Up Audit Events
CREATE TABLE IF NOT EXISTS public.player_level_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    from_level INTEGER NOT NULL CHECK (from_level >= 1),
    to_level INTEGER NOT NULL CHECK (to_level > from_level),
    total_xp_at_event BIGINT NOT NULL CHECK (total_xp_at_event >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_player_level_events_user
    ON public.player_level_events(user_id, created_at DESC);

-- 8. Row Level Security & Least-Privilege Grants
--    ZERO direct INSERT/UPDATE/DELETE granted to anon or authenticated on all progression tables.
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_quests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.player_rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.player_level_events ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.achievements FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.user_achievements FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.quests FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.user_quests FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.player_rewards FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.player_level_events FROM PUBLIC, anon, authenticated;

GRANT SELECT ON TABLE public.achievements TO anon, authenticated, service_role;
GRANT SELECT ON TABLE public.quests TO anon, authenticated, service_role;
GRANT SELECT ON TABLE public.user_achievements TO authenticated, service_role;
GRANT SELECT ON TABLE public.user_quests TO authenticated, service_role;
GRANT SELECT ON TABLE public.player_rewards TO authenticated, service_role;
GRANT SELECT ON TABLE public.player_level_events TO authenticated, service_role;

DROP POLICY IF EXISTS "Public can view achievements catalog" ON public.achievements;
CREATE POLICY "Public can view achievements catalog"
ON public.achievements FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Public can view quests catalog" ON public.quests;
CREATE POLICY "Public can view quests catalog"
ON public.quests FOR SELECT TO anon, authenticated USING (is_active = true);

DROP POLICY IF EXISTS "Users can view own achievements" ON public.user_achievements;
CREATE POLICY "Users can view own achievements"
ON public.user_achievements FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view own quests" ON public.user_quests;
CREATE POLICY "Users can view own quests"
ON public.user_quests FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view own rewards" ON public.player_rewards;
CREATE POLICY "Users can view own rewards"
ON public.player_rewards FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view own level events" ON public.player_level_events;
CREATE POLICY "Users can view own level events"
ON public.player_level_events FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- 9. Idempotent Seed: Achievements Catalog
INSERT INTO public.achievements (
    slug, title, description, category, rarity, xp_reward,
    condition_type, target_value, requires_verified, reward_type, reward_code, reward_label
) VALUES
    ('first-game', 'Langkah Pertama', 'Selesaikan sesi permainan pertamamu di ArcadeHub.', 'milestone', 'common', 25,
     'games_played', 1, false, 'badge', 'badge_first_step', 'Lencana Langkah Pertama'),
    ('first-personal-best', 'Rekor Perdana', 'Catat skor pribadi terbaik pertamamu.', 'milestone', 'common', 30,
     'personal_best', 1, false, 'badge', 'badge_first_pb', 'Lencana Rekor Perdana'),
    ('multi-game-explorer', 'Penjelajah Arkade', 'Mainkan minimal 3 game berbeda di ArcadeHub.', 'explorer', 'rare', 60,
     'unique_games', 3, false, 'title', 'title_explorer', 'Gelar: Penjelajah Arkade'),
    ('dedicated-player', 'Pemain Setia', 'Selesaikan 10 sesi permainan di ArcadeHub.', 'dedication', 'rare', 80,
     'games_played', 10, false, 'frame', 'frame_ink_border', 'Bingkai: Garis Tinta'),
    ('score-milestone', 'Pemburu Skor Terverifikasi', 'Raih skor terverifikasi server minimal 500 poin.', 'competitive', 'epic', 120,
     'verified_score_milestone', 500, true, 'badge', 'badge_verified_500', 'Lencana Skor Terverifikasi'),
    ('weekly-champion', 'Juara Kompetitif', 'Raih skor terverifikasi server minimal 2.000 poin.', 'competitive', 'legendary', 200,
     'verified_score_milestone', 2000, true, 'title', 'title_champion', 'Gelar: Juara Kompetitif'),
    ('level-5-veteran', 'Veteran Level 5', 'Capai Level 5 melalui aktivitas dan misi.', 'dedication', 'epic', 100,
     'player_level', 5, false, 'frame', 'frame_crimson_edge', 'Bingkai: Tepi Crimson')
ON CONFLICT (slug) DO NOTHING;

-- 10. Idempotent Seed: Daily & Weekly Quests Catalog
INSERT INTO public.quests (
    slug, title, description, cadence, quest_type, target_value,
    xp_reward, requires_verified, reward_type, reward_code, reward_label
) VALUES
    ('daily-play-1', 'Pemanasan Harian', 'Selesaikan 1 sesi permainan hari ini.', 'daily', 'play_sessions', 1,
     20, false, 'xp_bonus', 'xp_daily_1', '+20 XP Harian'),
    ('daily-play-2-games', 'Variasi Arkade', 'Mainkan 2 game berbeda hari ini.', 'daily', 'play_unique_games', 2,
     35, false, 'xp_bonus', 'xp_daily_2', '+35 XP Eksplorasi'),
    ('daily-beat-pb', 'Lampaui Rekor', 'Pecahkan rekor skor pribadimu hari ini.', 'daily', 'beat_personal_best', 1,
     40, false, 'badge', 'badge_daily_pb', 'Lencana Pemecah Rekor'),
    ('daily-verified-score', 'Tantangan Terverifikasi', 'Capai skor terverifikasi server minimal 300 hari ini.', 'daily', 'reach_verified_score', 300,
     50, true, 'xp_bonus', 'xp_daily_verified', '+50 XP Kompetitif'),
    ('weekly-play-5', 'Maraton Mingguan', 'Selesaikan 5 sesi permainan minggu ini.', 'weekly', 'play_sessions', 5,
     75, false, 'xp_bonus', 'xp_weekly_5', '+75 XP Mingguan'),
    ('weekly-play-4-games', 'Penguasa Katalog', 'Mainkan keempat game ArcadeHub minggu ini.', 'weekly', 'play_unique_games', 4,
     100, false, 'title', 'title_catalog_master', 'Gelar: Penguasa Katalog'),
    ('weekly-beat-3-pb', 'Tiga Rekor Baru', 'Pecahkan rekor skor pribadi 3 kali minggu ini.', 'weekly', 'beat_personal_best', 3,
     110, false, 'frame', 'frame_weekly_gold', 'Bingkai: Edisi Mingguan'),
    ('weekly-verified-champion', 'Elit Mingguan', 'Capai skor terverifikasi server minimal 1.000 minggu ini.', 'weekly', 'reach_verified_score', 1000,
     150, true, 'badge', 'badge_weekly_elite', 'Lencana Elit Mingguan')
ON CONFLICT (slug) DO NOTHING;

-- 11. Server-Only Atomic RPC: Evaluate Player Progression after valid score submission
CREATE OR REPLACE FUNCTION public.evaluate_player_progression(
    p_user_id UUID,
    p_game_id UUID,
    p_score INTEGER,
    p_verification_status TEXT,
    p_is_new_best BOOLEAN,
    p_new_level INTEGER
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_now TIMESTAMPTZ := now();
    v_daily_key TEXT := to_char(v_now AT TIME ZONE 'UTC', 'YYYY-MM-DD');
    v_weekly_key TEXT := to_char(v_now AT TIME ZONE 'UTC', 'IYYY-"W"IW');
    v_games_played INTEGER := 0;
    v_unique_games INTEGER := 0;
    v_total_xp BIGINT := 0;
    v_prev_level INTEGER := 1;
    v_leveled_up BOOLEAN := false;
    v_ach RECORD;
    v_q RECORD;
    v_ach_progress INTEGER;
    v_unlocked_slugs TEXT[] := ARRAY[]::TEXT[];
    v_was_unlocked BOOLEAN;
    v_period_key TEXT;
    v_q_next_progress INTEGER;
    v_is_verified BOOLEAN := (p_verification_status = 'verified');
BEGIN
    PERFORM pg_advisory_xact_lock(hashtext(p_user_id::text));

    SELECT games_played, total_xp, level
    INTO v_games_played, v_total_xp, v_prev_level
    FROM public.player_stats
    WHERE user_id = p_user_id;

    v_games_played := COALESCE(v_games_played, 0);
    v_total_xp := COALESCE(v_total_xp, 0);
    v_prev_level := COALESCE(v_prev_level, 1);

    -- Update player level & log level-up event if level increased
    IF p_new_level > v_prev_level THEN
        v_leveled_up := true;
        UPDATE public.player_stats
        SET level = p_new_level
        WHERE user_id = p_user_id;

        INSERT INTO public.player_level_events (user_id, from_level, to_level, total_xp_at_event)
        VALUES (p_user_id, v_prev_level, p_new_level, v_total_xp);
    END IF;

    SELECT COUNT(DISTINCT game_id)::INTEGER
    INTO v_unique_games
    FROM public.game_scores
    WHERE user_id = p_user_id;

    -- Evaluate Achievements
    FOR v_ach IN SELECT * FROM public.achievements LOOP
        -- Competitive achievements strictly require server-verified gameplay
        IF v_ach.requires_verified AND NOT v_is_verified THEN
            CONTINUE;
        END IF;

        v_ach_progress := CASE v_ach.condition_type
            WHEN 'games_played' THEN v_games_played
            WHEN 'unique_games' THEN v_unique_games
            WHEN 'personal_best' THEN CASE WHEN p_is_new_best THEN 1 ELSE 0 END
            WHEN 'verified_score_milestone' THEN CASE WHEN v_is_verified THEN p_score ELSE 0 END
            WHEN 'player_level' THEN GREATEST(v_prev_level, p_new_level)
            ELSE 0
        END;

        SELECT (unlocked_at IS NOT NULL)
        INTO v_was_unlocked
        FROM public.user_achievements
        WHERE user_id = p_user_id AND achievement_id = v_ach.id;

        INSERT INTO public.user_achievements (user_id, achievement_id, progress, unlocked_at)
        VALUES (
            p_user_id,
            v_ach.id,
            LEAST(v_ach.target_value, GREATEST(0, v_ach_progress)),
            CASE WHEN v_ach_progress >= v_ach.target_value THEN v_now ELSE NULL END
        )
        ON CONFLICT (user_id, achievement_id) DO UPDATE SET
            progress = GREATEST(public.user_achievements.progress, EXCLUDED.progress),
            unlocked_at = COALESCE(public.user_achievements.unlocked_at, EXCLUDED.unlocked_at);

        IF COALESCE(v_was_unlocked, false) = false AND v_ach_progress >= v_ach.target_value THEN
            v_unlocked_slugs := array_append(v_unlocked_slugs, v_ach.slug);
        END IF;
    END LOOP;

    -- Evaluate Daily & Weekly Quests using server UTC period boundaries
    FOR v_q IN SELECT * FROM public.quests WHERE is_active = true LOOP
        IF v_q.requires_verified AND NOT v_is_verified THEN
            CONTINUE;
        END IF;

        v_period_key := CASE WHEN v_q.cadence = 'daily' THEN v_daily_key ELSE v_weekly_key END;

        v_q_next_progress := CASE v_q.quest_type
            WHEN 'play_sessions' THEN 1
            WHEN 'beat_personal_best' THEN CASE WHEN p_is_new_best THEN 1 ELSE 0 END
            WHEN 'reach_verified_score' THEN CASE WHEN v_is_verified THEN p_score ELSE 0 END
            WHEN 'play_unique_games' THEN (
                SELECT COUNT(DISTINCT game_id)::INTEGER
                FROM public.game_scores
                WHERE user_id = p_user_id
                  AND CASE
                      WHEN v_q.cadence = 'daily' THEN to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') = v_daily_key
                      ELSE to_char(created_at AT TIME ZONE 'UTC', 'IYYY-"W"IW') = v_weekly_key
                  END
            )
            ELSE 0
        END;

        IF v_q_next_progress <= 0 THEN
            CONTINUE;
        END IF;

        IF v_q.quest_type IN ('play_sessions', 'beat_personal_best') THEN
            INSERT INTO public.user_quests (user_id, quest_id, period_key, progress, completed_at)
            VALUES (
                p_user_id,
                v_q.id,
                v_period_key,
                LEAST(v_q.target_value, v_q_next_progress),
                CASE WHEN v_q_next_progress >= v_q.target_value THEN v_now ELSE NULL END
            )
            ON CONFLICT (user_id, quest_id, period_key) DO UPDATE SET
                progress = LEAST(v_q.target_value, public.user_quests.progress + v_q_next_progress),
                completed_at = COALESCE(
                    public.user_quests.completed_at,
                    CASE WHEN public.user_quests.progress + v_q_next_progress >= v_q.target_value THEN v_now ELSE NULL END
                );
        ELSE
            INSERT INTO public.user_quests (user_id, quest_id, period_key, progress, completed_at)
            VALUES (
                p_user_id,
                v_q.id,
                v_period_key,
                LEAST(v_q.target_value, v_q_next_progress),
                CASE WHEN v_q_next_progress >= v_q.target_value THEN v_now ELSE NULL END
            )
            ON CONFLICT (user_id, quest_id, period_key) DO UPDATE SET
                progress = LEAST(v_q.target_value, GREATEST(public.user_quests.progress, v_q_next_progress)),
                completed_at = COALESCE(
                    public.user_quests.completed_at,
                    CASE WHEN GREATEST(public.user_quests.progress, v_q_next_progress) >= v_q.target_value THEN v_now ELSE NULL END
                );
        END IF;
    END LOOP;

    RETURN jsonb_build_object(
        'level', GREATEST(v_prev_level, p_new_level),
        'leveled_up', v_leveled_up,
        'unlocked_achievements', to_jsonb(v_unlocked_slugs),
        'daily_period', v_daily_key,
        'weekly_period', v_weekly_key
    );
END;
$$;

REVOKE ALL ON FUNCTION public.evaluate_player_progression(UUID, UUID, INTEGER, TEXT, BOOLEAN, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.evaluate_player_progression(UUID, UUID, INTEGER, TEXT, BOOLEAN, INTEGER) TO service_role;

-- 12. Server-Only Atomic RPC: Idempotent Reward Claim (Quests, Achievements, Level Rewards)
CREATE OR REPLACE FUNCTION public.claim_progression_reward(
    p_user_id UUID,
    p_source_type TEXT,
    p_source_id TEXT,
    p_idempotency_key TEXT,
    p_reward_type TEXT,
    p_reward_code TEXT,
    p_reward_label TEXT,
    p_xp_reward INTEGER,
    p_new_level INTEGER,
    p_new_tier TEXT,
    p_period_key TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_now TIMESTAMPTZ := now();
    v_total_xp BIGINT := 0;
    v_prev_level INTEGER := 1;
    v_inserted INTEGER := 0;
BEGIN
    PERFORM pg_advisory_xact_lock(hashtext(p_user_id::text));

    -- Atomic idempotency check
    IF EXISTS (
        SELECT 1 FROM public.player_rewards
        WHERE user_id = p_user_id AND idempotency_key = p_idempotency_key
    ) THEN
        SELECT COALESCE(total_xp, 0), COALESCE(level, 1)
        INTO v_total_xp, v_prev_level
        FROM public.player_stats
        WHERE user_id = p_user_id;

        RETURN jsonb_build_object(
            'status', 'already_claimed',
            'xp_awarded', 0,
            'total_xp', v_total_xp,
            'level', v_prev_level
        );
    END IF;

    -- Mark source record as claimed (verifying eligibility inside the transaction)
    IF p_source_type = 'achievement' THEN
        UPDATE public.user_achievements ua
        SET claimed_at = v_now
        FROM public.achievements a
        WHERE ua.achievement_id = a.id
          AND ua.user_id = p_user_id
          AND a.slug = p_source_id
          AND ua.unlocked_at IS NOT NULL
          AND ua.claimed_at IS NULL;
        GET DIAGNOSTICS v_inserted = ROW_COUNT;
        IF v_inserted = 0 THEN
            RETURN jsonb_build_object('status', 'not_eligible', 'xp_awarded', 0);
        END IF;
    ELSIF p_source_type IN ('daily_quest', 'weekly_quest') THEN
        UPDATE public.user_quests uq
        SET claimed_at = v_now
        FROM public.quests q
        WHERE uq.quest_id = q.id
          AND uq.user_id = p_user_id
          AND q.slug = p_source_id
          AND uq.period_key = COALESCE(p_period_key, '')
          AND uq.completed_at IS NOT NULL
          AND uq.claimed_at IS NULL;
        GET DIAGNOSTICS v_inserted = ROW_COUNT;
        IF v_inserted = 0 THEN
            RETURN jsonb_build_object('status', 'not_eligible', 'xp_awarded', 0);
        END IF;
    END IF;

    -- Record reward ownership idempotently
    INSERT INTO public.player_rewards (
        user_id, reward_type, reward_code, reward_label, source_type, source_id, idempotency_key
    ) VALUES (
        p_user_id, p_reward_type, p_reward_code, p_reward_label, p_source_type, p_source_id, p_idempotency_key
    )
    ON CONFLICT (user_id, idempotency_key) DO NOTHING;

    -- Award XP transaction if applicable
    IF p_xp_reward > 0 THEN
        INSERT INTO public.xp_transactions (
            user_id, amount, reason, idempotency_key, metadata
        ) VALUES (
            p_user_id,
            p_xp_reward,
            'adjustment',
            p_idempotency_key,
            jsonb_build_object('source_type', p_source_type, 'source_id', p_source_id)
        )
        ON CONFLICT (user_id, idempotency_key) DO NOTHING;
    END IF;

    SELECT level INTO v_prev_level FROM public.player_stats WHERE user_id = p_user_id;
    v_prev_level := COALESCE(v_prev_level, 1);

    INSERT INTO public.player_stats (user_id, total_xp, level, tier, last_activity_at)
    VALUES (p_user_id, GREATEST(0, p_xp_reward), GREATEST(1, p_new_level), p_new_tier, v_now)
    ON CONFLICT (user_id) DO UPDATE SET
        total_xp = public.player_stats.total_xp + GREATEST(0, p_xp_reward),
        level = GREATEST(public.player_stats.level, p_new_level),
        tier = p_new_tier,
        last_activity_at = v_now
    RETURNING total_xp, level INTO v_total_xp, v_prev_level;

    RETURN jsonb_build_object(
        'status', 'claimed',
        'xp_awarded', GREATEST(0, p_xp_reward),
        'total_xp', v_total_xp,
        'level', v_prev_level
    );
END;
$$;

REVOKE ALL ON FUNCTION public.claim_progression_reward(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, INTEGER, INTEGER, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_progression_reward(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, INTEGER, INTEGER, TEXT, TEXT) TO service_role;

