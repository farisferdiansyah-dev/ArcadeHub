import { GameRuntimeType } from "./gameRegistry";

export type GameLifecycleState =
  | "idle"
  | "loading"
  | "playing"
  | "paused"
  | "completed"
  | "game_over"
  | "error";

export interface GameRuntimeCapabilities {
  canPause: boolean;
  canResume: boolean;
  canRestart: boolean;
  supportsFullscreen: boolean;
  supportsTouch: boolean;
  isolatedIframe: boolean;
}

export interface GameSessionPayload {
  score: number;
  durationSeconds: number;
  sessionId: string;
  outcome: "completed" | "game_over";
}

export interface EmbeddedGameProps {
  onSessionEnd: (payload: GameSessionPayload) => void;
  onStateChange?: (state: GameLifecycleState) => void;
}

export const RUNTIME_CAPABILITIES: Record<GameRuntimeType, GameRuntimeCapabilities> = {
  static_html5: {
    canPause: false, // Managed inside isolated iframe
    canResume: false,
    canRestart: true, // Remount iframe
    supportsFullscreen: true,
    supportsTouch: true,
    isolatedIframe: true,
  },
  html5_canvas: {
    canPause: true,
    canResume: true,
    canRestart: true,
    supportsFullscreen: true,
    supportsTouch: true,
    isolatedIframe: false,
  },
  react_component: {
    canPause: true,
    canResume: true,
    canRestart: true,
    supportsFullscreen: true,
    supportsTouch: true,
    isolatedIframe: false,
  },
  wasm: {
    canPause: true,
    canResume: true,
    canRestart: true,
    supportsFullscreen: true,
    supportsTouch: true,
    isolatedIframe: false,
  },
};

export function getRuntimeCapabilities(runtime: GameRuntimeType): GameRuntimeCapabilities {
  return RUNTIME_CAPABILITIES[runtime];
}

export function createSessionId(slug: string): string {
  return `${slug}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

