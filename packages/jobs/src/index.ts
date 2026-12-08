import { ScriptSchema } from "@avs/domain";
import { z } from "zod";

export const VIDEO_QUEUE = "video-render";

/** Hợp đồng job có phiên bản: đổi cấu trúc thì tăng v để job cũ không chạy sai. */
export const VideoJobPayloadSchema = z.object({
  v: z.literal(1),
  /** Cùng khóa này chỉ chạy một lần (chống bấm nhiều lần, chống chạy trùng). */
  idempotencyKey: z.string().min(1),
  workspaceId: z.string().min(1),
  productId: z.string().min(1),
  script: ScriptSchema,
  /** Đường dẫn ảnh trong thư mục lưu trữ, thứ tự = thứ tự cảnh (dùng vòng lại nếu thiếu). */
  imagePaths: z.array(z.string().min(1)).min(1).max(20),
});
export type VideoJobPayload = z.output<typeof VideoJobPayloadSchema>;

export interface VideoJobResult {
  outputPath: string;
  durationSec: number;
}

/** BullMQ cần host/port, không nhận chuỗi URL trực tiếp. */
export function redisConnection(url: string) {
  const u = new URL(url);
  return {
    host: u.hostname,
    port: Number(u.port || 6379),
    username: u.username || undefined,
    password: u.password || undefined,
    // BullMQ yêu cầu null để worker không tự bỏ lệnh chặn.
    maxRetriesPerRequest: null as null,
  };
}
