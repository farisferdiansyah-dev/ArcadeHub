import { describe, it, expect, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { AuthProvider } from "./AuthProvider";
import { FavoriteButton } from "./FavoriteButton";
import { AVATAR_PRESETS, PlayerAvatar } from "./PlayerAvatar";
import { validateUsername } from "@/services/profile";
import { addFavorite, getFavorites, removeFavorite } from "@/services/favorites";

afterEach(() => {
  cleanup();
});

describe("M3.2 Profile & Avatar Presets", () => {
  it("validates username format strictly", () => {
    expect(validateUsername("pemain_01")).toBeNull();
    expect(validateUsername("ab")).not.toBeNull();
    expect(validateUsername("bad user!")).not.toBeNull();
  });

  it("renders all 6 built-in geometric avatar presets", () => {
    expect(AVATAR_PRESETS.length).toBe(6);
    for (const preset of AVATAR_PRESETS) {
      const { container, unmount } = render(<PlayerAvatar avatarUrl={preset.id} size={48} />);
      expect(container.querySelector("svg")).not.toBeNull();
      unmount();
    }
  });
});

describe("M3.2 Favorites System", () => {
  it("prompts guest users to log in when clicking FavoriteButton", () => {
    render(
      <AuthProvider>
        <FavoriteButton gameId="a0000001-0000-0000-0000-000000000001" />
      </AuthProvider>
    );
    fireEvent.click(screen.getByRole("button", { name: /Simpan ke Favorit/i }));
    expect(screen.getByText(/Masuk untuk menyimpan favorit/i)).toBeDefined();
  });

  it("prevents duplicate favorites when adding the same game twice", async () => {
    const uid = "m32-dup-test-user";
    const gid = "a0000001-0000-0000-0000-000000000001";
    await addFavorite(uid, gid);
    await addFavorite(uid, gid);
    const favs = await getFavorites(uid);
    expect(favs.filter((g) => g.id === gid).length).toBe(1);
    await removeFavorite(uid, gid);
  });
});
