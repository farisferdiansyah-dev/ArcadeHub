-- ArcadeHub: Seed Initial Categories & Verified Games
-- Migration: 20261124000003_seed_initial_games.sql
-- Description: Seeds verified categories and initial candidate game records

-- 1. Seed Categories
INSERT INTO public.categories (id, name, slug, description, icon)
VALUES
    ('c0000001-0000-0000-0000-000000000001', 'Puzzle & Logic', 'puzzle', 'Challenging mental puzzles and sliding number games.', 'puzzle-piece'),
    ('c0000001-0000-0000-0000-000000000002', 'Arcade & Action', 'arcade', 'Fast-paced paddle ball, deflection, and reflex games.', 'gamepad'),
    ('c0000001-0000-0000-0000-000000000003', 'Endless Runner', 'runner', 'Infinite obstacle avoidance and rhythm reflex games.', 'gauge'),
    ('c0000001-0000-0000-0000-000000000004', 'Classic', 'classic', 'Retro computing history and early browser arcade titles.', 'trophy')
ON CONFLICT (slug) DO NOTHING;

-- 2. Seed Initial Verified Game Records
-- Game 1: 2048 (VERIFIED - MIT License)
INSERT INTO public.games (
    id, title, slug, description, category_id, source_type,
    play_url, embed_allowed, thumbnail_url, banner_url,
    author, license, source_code_url,
    view_count, play_count, popularity_score, is_published, metadata
) VALUES (
    'a0000001-0000-0000-0000-000000000001',
    '2048',
    '2048',
    'Join the numbers and get to the 2048 tile! A beloved open-source sliding puzzle.',
    'c0000001-0000-0000-0000-000000000001',
    'open_source',
    '/games/2048/index.html',
    true,
    '/thumbnails/2048.webp',
    '/banners/2048.webp',
    'Gabriele Cirulli',
    'MIT',
    'https://github.com/gabrielecirulli/2048',
    1250, 680, 89.5,
    true,
    '{"dimensions": [4, 4], "controls": ["arrow_keys", "touch_swipe"]}'::jsonb
) ON CONFLICT (slug) DO NOTHING;

-- Game 2: Canvas Breakout (VERIFIED - MIT License)
INSERT INTO public.games (
    id, title, slug, description, category_id, source_type,
    play_url, embed_allowed, thumbnail_url, banner_url,
    author, license, source_code_url,
    view_count, play_count, popularity_score, is_published, metadata
) VALUES (
    'a0000001-0000-0000-0000-000000000002',
    'Canvas Breakout',
    'canvas-breakout',
    'Classic brick breaking paddle arcade game built on pure HTML5 Canvas.',
    'c0000001-0000-0000-0000-000000000002',
    'open_source',
    '/games/breakout/index.html',
    true,
    '/thumbnails/breakout.webp',
    '/banners/breakout.webp',
    'Andrzej Mazur / MDN Web Docs',
    'MIT',
    'https://github.com/end3r/Gamedev-Canvas-tutorial',
    820, 410, 72.0,
    true,
    '{"controls": ["keyboard_arrows", "mouse_move"]}'::jsonb
) ON CONFLICT (slug) DO NOTHING;

-- Game 3: Chromium Dino Runner (VERIFIED - BSD-3-Clause)
INSERT INTO public.games (
    id, title, slug, description, category_id, source_type,
    play_url, embed_allowed, thumbnail_url, banner_url,
    author, license, source_code_url,
    view_count, play_count, popularity_score, is_published, metadata
) VALUES (
    'a0000001-0000-0000-0000-000000000003',
    'Dino Runner',
    'chromium-dino',
    'The iconic browser offline dinosaur obstacle runner with cacti and pterodactyls.',
    'c0000001-0000-0000-0000-000000000003',
    'open_source',
    '/games/dino/index.html',
    true,
    '/thumbnails/dino.webp',
    '/banners/dino.webp',
    'The Chromium Authors',
    'BSD-3-Clause',
    'https://chromium.googlesource.com/chromium/src',
    2100, 1420, 95.0,
    true,
    '{"controls": ["spacebar", "arrow_up", "arrow_down"]}'::jsonb
) ON CONFLICT (slug) DO NOTHING;

-- Game 4: Classic Snake (VERIFIED - MIT License)
INSERT INTO public.games (
    id, title, slug, description, category_id, source_type,
    play_url, embed_allowed, thumbnail_url, banner_url,
    author, license, source_code_url,
    view_count, play_count, popularity_score, is_published, metadata
) VALUES (
    'a0000001-0000-0000-0000-000000000004',
    'Retro Snake',
    'retro-snake',
    'Maneuver the growing snake, consume food, and avoid colliding into walls.',
    'c0000001-0000-0000-0000-000000000004',
    'open_source',
    '/games/snake/index.html',
    true,
    '/thumbnails/snake.webp',
    '/banners/snake.webp',
    'Open Source Game Community',
    'MIT',
    'https://github.com/patorjk/JavaScript-Snake',
    640, 290, 64.5,
    true,
    '{"grid_size": "20x20", "controls": ["arrow_keys", "wasd"]}'::jsonb
) ON CONFLICT (slug) DO NOTHING;

-- Game 5: Hextris (PENDING REVIEW - GPL-3.0 Copyleft Review Required)
-- Stored with is_published = false until legal review of GPL asset distribution is approved.
INSERT INTO public.games (
    id, title, slug, description, category_id, source_type,
    play_url, embed_allowed, thumbnail_url, banner_url,
    author, license, source_code_url,
    view_count, play_count, popularity_score, is_published, metadata
) VALUES (
    'a0000001-0000-0000-0000-000000000005',
    'Hextris',
    'hextris',
    'Fast-paced hexagonal puzzle game inspired by Tetris. (Pending legal GPL-3.0 copyleft clearance).',
    'c0000001-0000-0000-0000-000000000001',
    'open_source',
    'https://hextris.io/',
    true,
    '/thumbnails/hextris.webp',
    '/banners/hextris.webp',
    'Logan Engstrom & Garrett Finucane',
    'GPL-3.0',
    'https://github.com/Hextris/hextris',
    0, 0, 0.0,
    false, -- Pending legal approval
    '{"verification_status": "pending_gpl_review", "flag": "copyleft_asset_check"}'::jsonb
) ON CONFLICT (slug) DO NOTHING;
