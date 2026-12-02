# ArcadeHub

ArcadeHub is a Manga Editorial browser gaming platform built with **Next.js 15**, **React 19**, **TypeScript**, **Supabase PostgreSQL (RLS)**, and a **C++20 / WebAssembly** player intelligence engine.

## Playable Games
1. **2048** (`public/games/2048/`) — MIT License
2. **Canvas Breakout** (`public/games/breakout/`) — MIT License
3. **Chromium Dino Runner** (`public/games/dino/`) — BSD-3-Clause License
4. **Retro Snake** (`public/games/snake/`) — MIT License

## Core Platform Features
- **Phase 1 — Competitive Foundation:** Global Leaderboard (`/peringkat`), Per-Game Leaderboards (`/peringkat/[slug]` & embedded on `/games/[slug]`), 8-tier XP ranking (`Pemula` → `Grandmaster`), Player Ranking Profile (`/profil`), and fail-closed server-side score validation (`POST /api/scores/session`, `POST /api/scores/submit`).
- **Phase 2 — Player Progression:** Centralized 15-level XP system, Achievements catalog & unlock tracking, Daily & Weekly Quests (server UTC period resets), Cosmetic & XP Reward Progression (`GET /api/progression`, `POST /api/progression/claim`), and Progression Dashboard (`/progres`).
- **C++20 / WebAssembly Intelligence Engine:** Player analytics & personalized recommendations powered by native C++20/WASM (`engine/src/analytics.cpp`, `engine/src/json.cpp`) implementing built-in 1D, 2D, and 3D arrays, loops, conditionals, `switch`, functions, and `void` procedures.

## Database Architecture (Supabase Migrations)
All migrations under `supabase/migrations/` are strictly additive and enforce Row Level Security (RLS):
- `20261124000001`–`20261129000008`: Core catalog, `profiles`, `public_profiles` view, `favorites`, `game_history`, atomic `record_game_session` RPC, and strict RLS.
- `20261201000009_competitive_foundation.sql`: `player_stats`, `game_scores`, `xp_transactions`, `score_submission_events`, `global_leaderboard_view`, `game_leaderboard_view`, and server-only `submit_competitive_score` RPC (`service_role` only).
- `20261201000010_player_progression.sql`: `achievements`, `user_achievements`, `quests`, `user_quests`, `player_rewards`, `player_level_events`, and server-only `evaluate_player_progression` & `claim_progression_reward` RPCs (`service_role` only).

## API Endpoints
- `POST /api/scores/session`: Issues an HMAC-SHA256 signed game session token bound to the authenticated Supabase user.
- `POST /api/scores/submit`: Authenticates Bearer JWT, validates via Zod + game-specific plausibility rules + rate limiting + idempotency, fails closed (`503`) if `SUPABASE_SERVICE_ROLE_KEY` is unavailable, classifies iframe scores honestly as `unverified` (no competitive bonus XP), and evaluates Phase 2 progression atomically.
- `GET /api/progression`: Returns authenticated player level, XP progress, achievements, daily/weekly quests (UTC boundaries), level rewards, and claimed reward history.
- `POST /api/progression/claim`: Atomically claims eligible level, achievement, daily quest, or weekly quest rewards with idempotency protection and fail-closed server validation.

## Environment Variable Names
Never commit `.env.local` or secret values. Required variable **names**:
- `NEXT_PUBLIC_SUPABASE_URL` — Public Supabase project URL (client + server)
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Public Supabase anon key (client + server)
- `SUPABASE_SERVICE_ROLE_KEY` — **Server-only** Supabase service role key (required for competitive score & progression RPCs; never prefix with `NEXT_PUBLIC_`)
- `SCORE_SESSION_SECRET` — **Server-only** recommended 32+ byte random secret for stateless HMAC-SHA256 session tokens
- `ARCADE_ENGINE_PATH` — Local path to native C++ engine binary (`./engine/bin/arcade_engine.exe`)

## Prerequisites & Commands
- Node.js 22+, CMake 3.20+, MinGW-W64 GCC 14+ (C++20)

```bash
# Build native C++20 engine
cmake -B engine/build -S engine -G "MinGW Makefiles"
cmake --build engine/build -j

# Run all verification suites
npx tsc --noEmit
npm test
./engine/bin/engine_test.exe
npm run build

# Run local development server
npm run dev
```
