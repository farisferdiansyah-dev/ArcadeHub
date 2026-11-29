# ArcadeHub — Architectural Reference & Technical Specification

## Overview
ArcadeHub is a web-based game aggregator platform built with Next.js (App Router), Supabase (Auth, PostgreSQL, Storage), and a deterministic C++20 computation engine for game ranking, similarity, and recommendations.

## Directory Structure
- `src/`: Next.js frontend application and BFF service layer.
  - `app/`: Next.js App Router pages, layouts, and styles.
  - `components/`: Modular UI components.
  - `lib/`: Shared utilities, including Supabase client wrapper.
  - `services/`: Server-side service layers, including native C++ engine runner.
  - `types/`: Shared TypeScript interfaces.
- `engine/`: High-performance C++20 computation engine.
  - `include/`: Header interfaces (`engine.hpp`, `json.hpp`).
  - `src/`: Core implementation and CLI entrypoint.
  - `tests/`: GoogleTest unit test suite.
  - `bin/`: Compiled native binaries (`arcade_engine.exe`, `engine_test.exe`).
- `docs/`: Technical specifications, PRD, and development roadmaps.
- `supabase/migrations/`: Database schema versioning (scheduled for M1).

## Node.js to C++ IPC Interface
- Communication is handled via `child_process.execFile` executing `arcade_engine.exe` with JSON payloads.
- Native C++ engine supports stdin/stdout streams and `--input '<json>'` arguments.
