-- ArcadeHub: Add Best Score, Last Score, and Play Count to game_history
-- Migration: 20261128000006_add_best_score_to_history.sql
-- Description: Extends existing public.game_history table for persistent personal best scores and session counts.
--              Reuses existing UUID PK, UNIQUE(user_id, game_id), indexes, RLS policies, and 000005 grants.

ALTER TABLE public.game_history
    ADD COLUMN IF NOT EXISTS best_score INTEGER NOT NULL DEFAULT 0 CHECK (best_score >= 0),
    ADD COLUMN IF NOT EXISTS last_score INTEGER NOT NULL DEFAULT 0 CHECK (last_score >= 0),
    ADD COLUMN IF NOT EXISTS play_count INTEGER NOT NULL DEFAULT 1 CHECK (play_count >= 1);
