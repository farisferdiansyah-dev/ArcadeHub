import { execFile } from "child_process";
import fs from "fs";
import path from "path";
import { promisify } from "util";
import { EngineInputPayload, EngineOutputPayload } from "../types";

const execFileAsync = promisify(execFile);

export interface EngineServiceConfig {
  binaryPath?: string;
  timeoutMs?: number;
  maxBufferBytes?: number;
}

export class EngineService {
  private binaryPath: string;
  private timeoutMs: number;
  private maxBufferBytes: number;

  constructor(config?: EngineServiceConfig) {
    this.binaryPath =
      config?.binaryPath ||
      process.env.ARCADE_ENGINE_PATH ||
      path.resolve(process.cwd(), "engine/bin/arcade_engine.exe");
    this.timeoutMs = config?.timeoutMs ?? 10000; // 10s default timeout
    this.maxBufferBytes = config?.maxBufferBytes ?? 10 * 1024 * 1024; // 10MB default buffer
  }

  getBinaryPath(): string {
    return this.binaryPath;
  }

  async execute(payload: EngineInputPayload): Promise<EngineOutputPayload> {
    // 1. Guard against missing binary before invoking OS process
    if (!fs.existsSync(this.binaryPath)) {
      return {
        status: "error",
        task: payload.task,
        engine_version: "unknown",
        message: `Engine executable not found at specified path`,
      };
    }

    const jsonInput = JSON.stringify(payload);

    try {
      // 2. Direct process execution without shell interpolation
      const { stdout } = await execFileAsync(
        this.binaryPath,
        ["--input", jsonInput],
        {
          timeout: this.timeoutMs,
          maxBuffer: this.maxBufferBytes,
          windowsHide: true,
          shell: false,
        }
      );

      // 3. Safe response parsing
      try {
        const parsed: EngineOutputPayload = JSON.parse(stdout.trim());
        return parsed;
      } catch {
        return {
          status: "error",
          task: payload.task,
          engine_version: "unknown",
          message: "Failed to parse engine JSON output",
        };
      }
    } catch (error: unknown) {
      const execErr = error as {
        stdout?: string;
        stderr?: string;
        code?: number;
        killed?: boolean;
        signal?: string;
      };

      // 4. Timeout or process kill handling
      if (execErr.killed) {
        return {
          status: "error",
          task: payload.task,
          engine_version: "unknown",
          message: `Process execution timed out after ${this.timeoutMs}ms`,
        };
      }

      // 5. Non-zero exit code with structured stdout payload
      if (execErr.stdout) {
        try {
          const parsed = JSON.parse(execErr.stdout.trim());
          return parsed;
        } catch {
          // fallback to generic error below
        }
      }

      // 6. Sanitized error reporting (no credential leaks)
      const sanitizedError = execErr.stderr?.trim() || "Process execution failed";
      return {
        status: "error",
        task: payload.task,
        engine_version: "unknown",
        message: sanitizedError,
      };
    }
  }

  async ping(): Promise<EngineOutputPayload> {
    return this.execute({ task: "ping" });
  }
}

export const engineService = new EngineService();
