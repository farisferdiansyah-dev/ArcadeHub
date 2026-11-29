import { describe, it, expect } from "vitest";
import {
  GAME_REGISTRY,
  getFeaturedRegistryEntries,
  getPublishedRegistryEntries,
  getRegistryEntryBySlug,
  validateGameRegistry,
} from "./gameRegistry";
import { createSessionId, getRuntimeCapabilities } from "./gameRuntime";
import { GAME_GUIDES } from "./gameGuides";

describe("ArcadeHub 2.0 Dynamic Game Registry & Runtime Adapter", () => {
  it("passes strict registry validation with zero errors", () => {
    const res = validateGameRegistry(GAME_REGISTRY);
    expect(res.errors).toEqual([]);
    expect(res.valid).toBe(true);
  });

  it("registers exactly 15 published games and excludes unpublished Hextris", () => {
    const published = getPublishedRegistryEntries();
    expect(published.length).toBe(15);
    expect(published.some((g) => g.slug === "hextris")).toBe(false);
    expect(getRegistryEntryBySlug("hextris")).toBeNull();
  });

  it("preserves all 4 original slugs and includes all 11 new game slugs with guides", () => {
    const expectedSlugs = [
      "2048",
      "canvas-breakout",
      "chromium-dino",
      "retro-snake",
      "maze-chaser",
      "space-defender",
      "minesweeper",
      "block-puzzle",
      "sky-hopper",
      "chess",
      "sokoban",
      "nonogram",
      "pong-duel",
      "memory-match",
      "type-rush",
    ];
    for (const slug of expectedSlugs) {
      const entry = getRegistryEntryBySlug(slug);
      expect(entry, `Missing registry entry for ${slug}`).not.toBeNull();
      expect(GAME_GUIDES[slug], `Missing Indonesian guide for ${slug}`).toBeDefined();
    }
  });

  it("returns featured games and explicit runtime capabilities", () => {
    expect(getFeaturedRegistryEntries().length).toBeGreaterThanOrEqual(2);
    expect(getRuntimeCapabilities("static_html5").isolatedIframe).toBe(true);
    expect(getRuntimeCapabilities("static_html5").canPause).toBe(false);
    expect(getRuntimeCapabilities("html5_canvas").canPause).toBe(true);
    expect(getRuntimeCapabilities("react_component").supportsTouch).toBe(true);
    expect(createSessionId("chess")).toMatch(/^chess-/);
  });
});

