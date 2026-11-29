import { describe, it, expect } from "vitest";
import { EngineService } from "./engine";
import path from "path";
import fs from "fs";

describe("EngineService Integration", () => {
  const binaryPath = path.resolve(process.cwd(), "engine/bin/arcade_engine.exe");
  const engine = new EngineService({ binaryPath });

  it("binary exists in engine/bin directory", () => {
    expect(fs.existsSync(binaryPath)).toBe(true);
  });

  it("handles missing executable safely without throwing uncaught exception", async () => {
    const invalidEngine = new EngineService({ binaryPath: "non_existent_engine.exe" });
    const res = await invalidEngine.ping();
    expect(res.status).toBe("error");
    expect(res.message).toContain("not found");
  });

  it("successfully pings native C++ engine via IPC", async () => {
    const res = await engine.ping();
    expect(res.status).toBe("ok");
    expect(res.task).toBe("ping");
    expect(res.engine_version).toBe("0.1.0-m0");
    expect(res.message).toContain("operational");
  });

  it("executes ranking task with structured items", async () => {
    const res = await engine.execute({
      task: "rank",
      items: [
        { id: "game-alpha", views: 200, plays: 100, duration: 300 },
        { id: "game-beta", views: 50, plays: 20, duration: 80 },
      ],
    });
    expect(res.status).toBe("ok");
    expect(res.task).toBe("rank");
    const data = res.data as { total_processed: number; ranked_items: Array<{ id: string; score: number }> };
    expect(data.total_processed).toBe(2);
    expect(data.ranked_items[0].id).toBe("game-alpha");
    expect(data.ranked_items[0].score).toBeGreaterThan(data.ranked_items[1].score);
  });

  it("handles unknown/invalid task safely with structured error", async () => {
    const res = await engine.execute({
      task: "invalid_task" as unknown as "ping",
    });
    expect(res.status).toBe("error");
    expect(res.message).toContain("Unrecognized");
  });
});
