-- ArcadeHub 2.0: Seed 2 New Categories & 11 Original ArcadeHub Games
-- Migration: 20261130000009_seed_arcadehub_20_games.sql
-- Description: Idempotently seeds 'strategy' and 'casual' categories plus the 11 new
--              ArcadeHub Original games using exact UUIDs from src/lib/gameRegistry.ts.
--              Uses source_type = 'authorized_embed' (supported by public.games CHECK constraint)
--              so first-party ArcadeHub originals are not mislabeled as third-party 'open_source'.
--              Preserves all existing rows, RLS policies, and RPC functions.

-- 1. Seed 2 New Categories
INSERT INTO public.categories (id, name, slug, description, icon)
VALUES
  (
    'c0000001-0000-0000-0000-000000000005',
    'Strategy',
    'strategy',
    'Turn-based tactics and board strategy games.',
    'chess'
  ),
  (
    'c0000001-0000-0000-0000-000000000006',
    'Casual',
    'casual',
    'Quick-session memory and typing skill games.',
    'sparkles'
  )
ON CONFLICT DO NOTHING;

-- 2. Seed 11 New ArcadeHub Original Games
INSERT INTO public.games (
  id, title, slug, description, category_id, source_type,
  play_url, embed_allowed, thumbnail_url, banner_url,
  author, license, source_code_url,
  view_count, play_count, popularity_score, is_published, metadata
)
VALUES
  (
    'a0000001-0000-0000-0000-000000000006',
    'Maze Chaser',
    'maze-chaser',
    'Collect all energy pellets across multi-level mazes while outsmarting patrolling chaser bots.',
    'c0000001-0000-0000-0000-000000000002',
    'authorized_embed',
    '/games/maze-chaser',
    true,
    'artwork:maze-chaser',
    NULL,
    'ArcadeHub Original',
    'MIT',
    'https://github.com/farisferdiansyah-dev/ArcadeHub',
    0, 0, 86.0,
    true,
    '{"runtime": "html5_canvas", "version": "2.0.0", "origin": "arcadehub_original", "licenseUrl": "https://opensource.org/licenses/MIT"}'::jsonb
  ),
  (
    'a0000001-0000-0000-0000-000000000007',
    'Space Defender',
    'space-defender',
    'Defend the sector from descending alien waves and defeat the Command Boss.',
    'c0000001-0000-0000-0000-000000000002',
    'authorized_embed',
    '/games/space-defender',
    true,
    'artwork:space-defender',
    NULL,
    'ArcadeHub Original',
    'MIT',
    'https://github.com/farisferdiansyah-dev/ArcadeHub',
    0, 0, 90.0,
    true,
    '{"runtime": "html5_canvas", "version": "2.0.0", "origin": "arcadehub_original", "licenseUrl": "https://opensource.org/licenses/MIT"}'::jsonb
  ),
  (
    'a0000001-0000-0000-0000-000000000008',
    'Minesweeper',
    'minesweeper',
    'Uncover every safe tile using numeric clues and flag hidden mines.',
    'c0000001-0000-0000-0000-000000000001',
    'authorized_embed',
    '/games/minesweeper',
    true,
    'artwork:minesweeper',
    NULL,
    'ArcadeHub Original',
    'MIT',
    'https://github.com/farisferdiansyah-dev/ArcadeHub',
    0, 0, 84.0,
    true,
    '{"runtime": "react_component", "version": "2.0.0", "origin": "arcadehub_original", "licenseUrl": "https://opensource.org/licenses/MIT"}'::jsonb
  ),
  (
    'a0000001-0000-0000-0000-000000000009',
    'Block Puzzle',
    'block-puzzle',
    'Rotate and stack falling tetromino blocks to clear full rows as speed escalates.',
    'c0000001-0000-0000-0000-000000000001',
    'authorized_embed',
    '/games/block-puzzle',
    true,
    'artwork:block-puzzle',
    NULL,
    'ArcadeHub Original',
    'MIT',
    'https://github.com/farisferdiansyah-dev/ArcadeHub',
    0, 0, 88.0,
    true,
    '{"runtime": "html5_canvas", "version": "2.0.0", "origin": "arcadehub_original", "licenseUrl": "https://opensource.org/licenses/MIT"}'::jsonb
  ),
  (
    'a0000001-0000-0000-0000-000000000010',
    'Sky Hopper',
    'sky-hopper',
    'Bounce across rising and moving sky platforms with crisp gravity physics and a mid-air boost.',
    'c0000001-0000-0000-0000-000000000003',
    'authorized_embed',
    '/games/sky-hopper',
    true,
    'artwork:sky-hopper',
    NULL,
    'ArcadeHub Original',
    'MIT',
    'https://github.com/farisferdiansyah-dev/ArcadeHub',
    0, 0, 76.0,
    true,
    '{"runtime": "html5_canvas", "version": "2.0.0", "origin": "arcadehub_original", "licenseUrl": "https://opensource.org/licenses/MIT"}'::jsonb
  ),
  (
    'a0000001-0000-0000-0000-000000000011',
    'Chess Arena',
    'chess',
    'Full-rule chess featuring castling, en passant, promotion, checkmate detection, AI opponent, and local 2-player mode.',
    'c0000001-0000-0000-0000-000000000005',
    'authorized_embed',
    '/games/chess',
    true,
    'artwork:chess',
    NULL,
    'ArcadeHub Original',
    'MIT',
    'https://github.com/farisferdiansyah-dev/ArcadeHub',
    0, 0, 92.0,
    true,
    '{"runtime": "react_component", "version": "2.0.0", "origin": "arcadehub_original", "licenseUrl": "https://opensource.org/licenses/MIT"}'::jsonb
  ),
  (
    'a0000001-0000-0000-0000-000000000012',
    'Sokoban Warehouse',
    'sokoban',
    'Push crates onto target pads across handcrafted warehouse puzzles with full undo support.',
    'c0000001-0000-0000-0000-000000000001',
    'authorized_embed',
    '/games/sokoban',
    true,
    'artwork:sokoban',
    NULL,
    'ArcadeHub Original',
    'MIT',
    'https://github.com/farisferdiansyah-dev/ArcadeHub',
    0, 0, 74.0,
    true,
    '{"runtime": "react_component", "version": "2.0.0", "origin": "arcadehub_original", "licenseUrl": "https://opensource.org/licenses/MIT"}'::jsonb
  ),
  (
    'a0000001-0000-0000-0000-000000000013',
    'Nonogram Logic',
    'nonogram',
    'Deduce hidden pixel art grids using row and column numeric clues.',
    'c0000001-0000-0000-0000-000000000001',
    'authorized_embed',
    '/games/nonogram',
    true,
    'artwork:nonogram',
    NULL,
    'ArcadeHub Original',
    'MIT',
    'https://github.com/farisferdiansyah-dev/ArcadeHub',
    0, 0, 78.0,
    true,
    '{"runtime": "react_component", "version": "2.0.0", "origin": "arcadehub_original", "licenseUrl": "https://opensource.org/licenses/MIT"}'::jsonb
  ),
  (
    'a0000001-0000-0000-0000-000000000014',
    'Pong Duel',
    'pong-duel',
    'Classic arcade table tennis with spin physics, 1P vs AI mode, and local 2-player duels.',
    'c0000001-0000-0000-0000-000000000002',
    'authorized_embed',
    '/games/pong-duel',
    true,
    'artwork:pong-duel',
    NULL,
    'ArcadeHub Original',
    'MIT',
    'https://github.com/farisferdiansyah-dev/ArcadeHub',
    0, 0, 75.0,
    true,
    '{"runtime": "html5_canvas", "version": "2.0.0", "origin": "arcadehub_original", "licenseUrl": "https://opensource.org/licenses/MIT"}'::jsonb
  ),
  (
    'a0000001-0000-0000-0000-000000000015',
    'Memory Match',
    'memory-match',
    'Flip cards and match all symbol pairs with minimal moves across 3 difficulty tiers.',
    'c0000001-0000-0000-0000-000000000006',
    'authorized_embed',
    '/games/memory-match',
    true,
    'artwork:memory-match',
    NULL,
    'ArcadeHub Original',
    'MIT',
    'https://github.com/farisferdiansyah-dev/ArcadeHub',
    0, 0, 72.0,
    true,
    '{"runtime": "react_component", "version": "2.0.0", "origin": "arcadehub_original", "licenseUrl": "https://opensource.org/licenses/MIT"}'::jsonb
  ),
  (
    'a0000001-0000-0000-0000-000000000016',
    'Type Rush',
    'type-rush',
    'Race the clock to type escalating word tiers with live WPM and accuracy metrics.',
    'c0000001-0000-0000-0000-000000000006',
    'authorized_embed',
    '/games/type-rush',
    true,
    'artwork:type-rush',
    NULL,
    'ArcadeHub Original',
    'MIT',
    'https://github.com/farisferdiansyah-dev/ArcadeHub',
    0, 0, 80.0,
    true,
    '{"runtime": "react_component", "version": "2.0.0", "origin": "arcadehub_original", "licenseUrl": "https://opensource.org/licenses/MIT"}'::jsonb
  )
ON CONFLICT DO NOTHING;
