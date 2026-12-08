import { execFile } from "node:child_process";
import { mkdtemp, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";
import { hasFfmpeg, renderSlideshow, sceneFfmpegArgs } from "./index";

const run = promisify(execFile);

describe("video-templates", () => {
  it("lệnh ffmpeg ra khung dọc 1080x1920", () => {
    const args = sceneFfmpegArgs({ imagePath: "a.jpg", audioPath: "a.wav", durationSec: 2 }, "out.mp4");
    expect(args.join(" ")).toContain("s=1080x1920");
    expect(args.at(-1)).toBe("out.mp4");
  });

  it("dựng 2 cảnh thành mp4 (bỏ qua nếu máy chưa có ffmpeg)", async (ctx) => {
    if (!(await hasFfmpeg())) return ctx.skip();
    const dir = await mkdtemp(path.join(tmpdir(), "avs-vt-"));
    const mk = async (name: string, color: string) => {
      const img = path.join(dir, `${name}.png`);
      const wav = path.join(dir, `${name}.wav`);
      await run("ffmpeg", ["-y", "-f", "lavfi", "-i", `color=c=${color}:s=1200x900`, "-frames:v", "1", img]);
      await run("ffmpeg", ["-y", "-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo", "-t", "1", wav]);
      return { imagePath: img, audioPath: wav, durationSec: 1 };
    };
    const scenes = [await mk("a", "red"), await mk("b", "blue")];
    const out = path.join(dir, "out.mp4");
    const res = await renderSlideshow({ scenes, workDir: path.join(dir, "work"), outPath: out });
    expect(res.durationSec).toBe(2);
    expect((await stat(out)).size).toBeGreaterThan(1000);
    const probe = await run("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", out]);
    expect(probe.stdout.trim()).toBe("1080,1920");
  });
});
