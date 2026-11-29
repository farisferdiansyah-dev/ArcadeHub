import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { Navbar } from "@/components/Navbar";

afterEach(() => {
  cleanup();
});

describe("Navbar Component (Indonesian Localization)", () => {
  it("renders ArcadeHub brand and Indonesian navigation links", () => {
    render(<Navbar />);
    expect(screen.getByText("ArcadeHub")).toBeDefined();
    expect(screen.getByText("Beranda")).toBeDefined();
    expect(screen.getByText("Katalog Game")).toBeDefined();
    expect(screen.getByText("Lisensi")).toBeDefined();
  });
});
