import { execFile } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);

export const OUTPUT_WIDTH = 1080;
export const OUTPUT_HEIGHT = 1920;
export const FPS = 30;

export interface RenderScene {
  imagePath: string;
  audioPath: string;
  durationSec: number;
}

export async function hasFfmpeg(): Promise<boolean> {
  try {
    await run("ffmpeg", ["-version"]);
    return true;
  } catch {
    return false;
  }
}

/**
 * Dựng một cảnh: ảnh + zoom chậm + giọng đọc, xuất 1080x1920 30fps.
 * Phóng ảnh to gấp đôi trước khi zoompan để chuyển động mượt, không bị rung.
 */
export function sceneFfmpegArgs(scene: RenderScene, outPath: string): string[] {
  const frames = Math.max(1, Math.round(scene.durationSec * FPS));
  const w2 = OUTPUT_WIDTH * 2;
  const h2 = OUTPUT_HEIGHT * 2;
  const vf = [
    `scale=${w2}:${h2}:force_original_aspect_ratio=increase`,
    `crop=${w2}:${h2}`,
    `zoompan=z='min(zoom+0.0015,1.25)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=${OUTPUT_WIDTH}x${OUTPUT_HEIGHT}:fps=${FPS}`,
    "format=yuv420p",
  ].join(",");
  return [
    "-y",
    "-loop", "1", "-framerate", String(FPS), "-i", scene.imagePath,
    "-i", scene.audioPath,
    "-vf", vf,
    "-af", "apad",
    "-t", scene.durationSec.toFixed(2),
    "-c:v", "libx264", "-preset", "veryfast", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-ar", "44100", "-ac", "2",
    outPath,
  ];
}

/** Dựng từng cảnh rồi nối lại thành một video. Mỗi cảnh là một file riêng để chỉ dựng lại cảnh bị sửa. */
export async function renderSlideshow(opts: {
  scenes: RenderScene[];
  workDir: string;
  outPath: string;
}): Promise<{ outputPath: string; durationSec: number }> {
  if (opts.scenes.length === 0) throw new Error("Cần ít nhất một cảnh");
  await mkdir(opts.workDir, { recursive: true });
  await mkdir(path.dirname(opts.outPath), { recursive: true });

  const clipPaths: string[] = [];
  for (const [i, scene] of opts.scenes.entries()) {
    const clip = path.join(opts.workDir, `scene-${i}.mp4`);
    await run("ffmpeg", sceneFfmpegArgs(scene, clip));
    clipPaths.push(clip);
  }

  const listFile = path.join(opts.workDir, "concat.txt");
  await writeFile(listFile, clipPaths.map((p) => `file '${p.replace(/'/g, "'\\''")}'`).join("\n"));
  await run("ffmpeg", ["-y", "-f", "concat", "-safe", "0", "-i", listFile, "-c", "copy", opts.outPath]);

  const durationSec = opts.scenes.reduce((s, x) => s + x.durationSec, 0);
  return { outputPath: opts.outPath, durationSec };
}
