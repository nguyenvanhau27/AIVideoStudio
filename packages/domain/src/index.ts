import { z } from "zod";

/** Mọi dữ liệu nghiệp vụ thuộc một workspace. Chưa có đăng nhập thì dùng "demo". */
export const DEFAULT_WORKSPACE_ID = "demo";

export const ProductInputSchema = z.object({
  name: z.string().trim().min(1).max(200),
  /** Giá theo VNĐ, số nguyên. */
  price: z.number().int().nonnegative().optional(),
  offer: z.string().trim().max(300).optional(),
  /** Đặc điểm sản phẩm đã được người dùng xác nhận. AI chỉ được dùng danh sách này. */
  facts: z.array(z.string().trim().min(1).max(300)).max(20).default([]),
});
export type ProductInput = z.output<typeof ProductInputSchema>;

export interface Product extends ProductInput {
  id: string;
  workspaceId: string;
  createdAt: string;
}

export const SceneSchema = z.object({
  index: z.number().int().nonnegative(),
  /** Lời đọc của cảnh. */
  narration: z.string().trim().min(1).max(400),
  /** Chữ hiện trên màn hình (tùy chọn). */
  onScreenText: z.string().trim().max(120).optional(),
});
export type Scene = z.output<typeof SceneSchema>;

export const ScriptSchema = z.object({
  title: z.string().trim().min(1).max(120),
  scenes: z.array(SceneSchema).min(1).max(12),
});
export type Script = z.output<typeof ScriptSchema>;

export const ScriptListSchema = z.array(ScriptSchema).min(1).max(5);

export type JobStatus = "waiting" | "active" | "completed" | "failed" | "unknown";

/** Gạch đầu dòng trạng thái đăng bài: mỗi kênh một bản ghi riêng (làm ở giai đoạn sau). */
export type PublishStatus = "scheduled" | "uploading" | "processing" | "published" | "failed" | "needs_reconnect" | "unknown";
