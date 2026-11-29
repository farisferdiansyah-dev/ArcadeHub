"use client";

import dynamic from "next/dynamic";
import { Component, ComponentType, ReactNode } from "react";
import { EmbeddedGameProps, GameLifecycleState } from "@/lib/gameRuntime";

interface BoundaryProps {
  slug: string;
  onErrorState?: (state: GameLifecycleState) => void;
  children: ReactNode;
}

interface BoundaryState {
  hasError: boolean;
}

export class GameRuntimeErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onErrorState?.("error");
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="flex min-h-[300px] flex-col items-center justify-center gap-3 bg-ink p-8 text-center"
        >
          <p className="font-mono text-xs font-bold uppercase text-crimson">
            Runtime &ldquo;{this.props.slug}&rdquo; mengalami kesalahan tak terduga.
          </p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false });
              this.props.onErrorState?.("playing");
            }}
            className="border-2 border-paper bg-crimson px-4 py-1.5 font-mono text-xs font-bold uppercase text-white"
          >
            Muat Ulang Runtime
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function LoadingStage() {
  return (
    <div
      role="status"
      className="flex min-h-[360px] items-center justify-center bg-ink p-8 text-center"
    >
      <p className="font-mono text-xs uppercase tracking-widest text-paper/80">
        Memuat runtime permainan...
      </p>
    </div>
  );
}

const LAZY_GAMES: Record<string, ComponentType<EmbeddedGameProps>> = {
  "maze-chaser": dynamic(() => import("@/games/MazeChaserGame"), {
    ssr: false,
    loading: LoadingStage,
  }),
  "space-defender": dynamic(() => import("@/games/SpaceDefenderGame"), {
    ssr: false,
    loading: LoadingStage,
  }),
  minesweeper: dynamic(() => import("@/games/MinesweeperGame"), {
    ssr: false,
    loading: LoadingStage,
  }),
  "block-puzzle": dynamic(() => import("@/games/BlockPuzzleGame"), {
    ssr: false,
    loading: LoadingStage,
  }),
  "sky-hopper": dynamic(() => import("@/games/SkyHopperGame"), {
    ssr: false,
    loading: LoadingStage,
  }),
  chess: dynamic(() => import("@/games/ChessGame"), {
    ssr: false,
    loading: LoadingStage,
  }),
  sokoban: dynamic(() => import("@/games/SokobanGame"), {
    ssr: false,
    loading: LoadingStage,
  }),
  nonogram: dynamic(() => import("@/games/NonogramGame"), {
    ssr: false,
    loading: LoadingStage,
  }),
  "pong-duel": dynamic(() => import("@/games/PongDuelGame"), {
    ssr: false,
    loading: LoadingStage,
  }),
  "memory-match": dynamic(() => import("@/games/MemoryMatchGame"), {
    ssr: false,
    loading: LoadingStage,
  }),
  "type-rush": dynamic(() => import("@/games/TypeRushGame"), {
    ssr: false,
    loading: LoadingStage,
  }),
};

interface GameRuntimeHostProps extends EmbeddedGameProps {
  slug: string;
}

export function GameRuntimeHost({ slug, onSessionEnd, onStateChange }: GameRuntimeHostProps) {
  const GameComponent = LAZY_GAMES[slug];
  if (!GameComponent) {
    return (
      <div role="alert" className="flex min-h-[300px] items-center justify-center bg-ink p-8 text-center">
        <p className="font-mono text-xs uppercase text-crimson">
          Runtime permainan untuk &ldquo;{slug}&rdquo; tidak ditemukan.
        </p>
      </div>
    );
  }
  return (
    <GameRuntimeErrorBoundary slug={slug} onErrorState={onStateChange}>
      <GameComponent onSessionEnd={onSessionEnd} onStateChange={onStateChange} />
    </GameRuntimeErrorBoundary>
  );
}

