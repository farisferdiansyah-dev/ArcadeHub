-- ArcadeHub Phase 1 Corrective Migration: Least-Privilege service_role Table Grants
-- Migration: 20261202000011_grant_service_role_competitive_tables.sql
-- Description: Grants exact least-privilege table access to service_role on the 4 Phase 1
--              competitive tables after REVOKE ALL ... FROM PUBLIC removed inherited defaults.
--              - SELECT on player_stats, game_scores, xp_transactions, score_submission_events
--              - INSERT on score_submission_events (append-only rejected/rate-limited audit trail)
--              No UPDATE or DELETE is granted; all competitive state mutations remain strictly
--              inside SECURITY DEFINER RPCs. Zero privileges added for anon or authenticated.
--              No identity/serial sequences exist on these UUID-keyed tables.

GRANT SELECT ON TABLE public.player_stats TO service_role;
GRANT SELECT ON TABLE public.game_scores TO service_role;
GRANT SELECT ON TABLE public.xp_transactions TO service_role;
GRANT SELECT, INSERT ON TABLE public.score_submission_events TO service_role;

