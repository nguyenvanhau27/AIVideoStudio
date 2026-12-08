import path from "node:path";
import type { TtsProvider } from "@avs/ai-providers";
import { VideoJobPayloadSchema, type VideoJobPayload, type VideoJobResult } from "@avs/jobs";
import { renderSlideshow } from "@avs/video-templates";

export interface PipelineDeps {
  tts: TtsProvider;
  /** Thư mục gốc lưu trữ. Mọi đường dẫn ảnh phải nằm trong đây. */
  storageDir: string;
  onProgress?: (percent: number) => void | Promise<void>;
}

/** Chặn đường dẫn thoát khỏi thư mục lưu trữ (ví dụ ../../etc/passwd). */
export function resolveInside(root: string, relativeOrAbsolute: string): string {
  const base = path.resolve(root);
  const full = path.resolve(base, relativeOrAbsolute);
  if (full !== base && !full.startsWith(base + path.sep)) {
    throw new Error(`Đường dẫn nằm ngoài thư mục lưu trữ: ${relativeOrAbsolute}`);
  }
  return full;
}

const safeName = (s: string) => s.replace(/[^a-zA-Z0-9_-]/g, "_");

/**
 * Luồng chính: kịch bản -> giọng đọc từng cảnh -> dựng video.
 * Hàm thuần theo dữ liệu vào, nhận phụ thuộc qua deps để test được bằng bộ giả lập.
 */
export async function runVideoPipeline(input: unknown, deps: PipelineDeps): Promise<VideoJobResult> {
  const payload: VideoJobPayload = VideoJobPayloadSchema.parse(input);
  const key = safeName(payload.idempotencyKey);
  const workDir = path.join(deps.storageDir, "work", key);
  const outPath = path.join(deps.storageDir, "videos", `${key}.mp4`);
  const images = payload.imagePaths.map((p) => resolveInside(deps.storageDir, p));

  const scenes = [];
  const total = payload.script.scenes.length;
  for (const [i, scene] of payload.script.scenes.entries()) {
    const audio = await deps.tts.synthesize(scene.narration, path.join(workDir, `scene-${i}.wav`));
    scenes.push({
      imagePath: images[i % images.length]!,
      audioPath: audio.path,
      // Thêm một nhịp nghỉ ngắn sau lời đọc.
      durationSec: Math.round((audio.durationSec + 0.4) * 100) / 100,
    });
    await deps.onProgress?.(Math.round(((i + 1) / (total + 1)) * 100));
  }

  const result = await renderSlideshow({ scenes, workDir, outPath });
  await deps.onProgress?.(100);
  return { outputPath: path.relative(deps.storageDir, result.outputPath), durationSec: result.durationSec };
}
