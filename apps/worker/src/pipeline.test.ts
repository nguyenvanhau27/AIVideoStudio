import { execFile } from "node:child_process";
import { mkdir, mkdtemp, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { FakeScriptProvider, FakeTtsProvider } from "@avs/ai-providers";
import { hasFfmpeg } from "@avs/video-templates";
import { describe, expect, it } from "vitest";
import { resolveInside, runVideoPipeline } from "./pipeline";

const run = promisify(execFile);

describe("pipeline", () => {
  it("chặn đường dẫn thoát khỏi thư mục lưu trữ", () => {
    expect(() => resolveInside("/data/storage", "../etc/passwd")).toThrow();
    expect(resolveInside("/data/storage", "images/a.jpg")).toBe("/data/storage/images/a.jpg");
  });

  it("từ chối payload sai cấu trúc", async () => {
    await expect(runVideoPipeline({ v: 1 }, { tts: new FakeTtsProvider(), storageDir: "/tmp" })).rejects.toThrow();
  });

  it("chạy trọn luồng với bộ giả lập (bỏ qua nếu thiếu ffmpeg)", async (ctx) => {
    if (!(await hasFfmpeg())) return ctx.skip();
    const storageDir = await mkdtemp(path.join(tmpdir(), "avs-pipe-"));
    await mkdir(path.join(storageDir, "images"), { recursive: true });
    await run("ffmpeg", ["-y", "-f", "lavfi", "-i", "color=c=green:s=1000x1000", "-frames:v", "1", path.join(storageDir, "images/a.png")]);

    const [script] = await new FakeScriptProvider().generateScripts({ name: "Áo thun", facts: ["Cotton 100%"] });
    const progress: number[] = [];
    const res = await runVideoPipeline(
      { v: 1, idempotencyKey: "test-1", workspaceId: "demo", productId: "p1", script, imagePaths: ["images/a.png"] },
      { tts: new FakeTtsProvider(), storageDir, onProgress: (p) => void progress.push(p) },
    );
    expect((await stat(path.join(storageDir, res.outputPath))).size).toBeGreaterThan(1000);
    expect(progress.at(-1)).toBe(100);
  });
});
