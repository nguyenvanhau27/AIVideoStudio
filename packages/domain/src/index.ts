import { z } from "zod";

/** Mọi dữ liệu nghiệp vụ thuộc một workspace. Chưa có đăng nhập thì dùng "demo". */
export const DEFAULT_WORKSPACE_ID = "demo";

/** Chuyển lỗi Zod thành map { [tên_trường]: câu_lỗi_tiếng_Việt } để giao diện hiện cạnh từng ô. */
export function toFieldErrors(error: z.ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_root";
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

/* ---------- Xác thực (AUTH) ---------- */

export const EmailSchema = z
  .string()
  .trim()
  .min(1, "Vui lòng nhập email.")
  .email("Email không hợp lệ.");

export const PasswordSchema = z
  .string()
  .min(1, "Vui lòng nhập mật khẩu.")
  .min(8, "Mật khẩu cần tối thiểu 8 ký tự.");

export const LoginInputSchema = z.object({
  email: EmailSchema,
  password: z.string().min(1, "Vui lòng nhập mật khẩu."),
});
export type LoginInput = z.output<typeof LoginInputSchema>;

export const RegisterInputSchema = z
  .object({
    email: EmailSchema,
    workspaceName: z
      .string()
      .trim()
      .min(1, "Vui lòng nhập tên không gian làm việc.")
      .max(100, "Tên không gian làm việc tối đa 100 ký tự."),
    password: PasswordSchema,
    confirmPassword: z.string().min(1, "Vui lòng nhập lại mật khẩu."),
    acceptedTerms: z.literal(true, {
      error: "Bạn cần đồng ý để tiếp tục.",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Mật khẩu nhập lại không khớp.",
  });
export type RegisterInput = z.output<typeof RegisterInputSchema>;

export const ForgotPasswordInputSchema = z.object({
  email: EmailSchema,
});
export type ForgotPasswordInput = z.output<typeof ForgotPasswordInputSchema>;

export const ResetPasswordInputSchema = z
  .object({
    password: PasswordSchema,
    confirmPassword: z.string().min(1, "Vui lòng nhập lại mật khẩu."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Mật khẩu nhập lại không khớp.",
  });
export type ResetPasswordInput = z.output<typeof ResetPasswordInputSchema>;

/* ---------- Sản phẩm (PRD) ---------- */

export const ProductInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập tên sản phẩm.")
    .max(200, "Tên sản phẩm tối đa 200 ký tự."),
  /** Giá theo VNĐ, số nguyên. */
  price: z
    .number({ error: "Giá bán phải là số." })
    .int("Giá bán phải là số nguyên.")
    .nonnegative("Giá bán không được âm.")
    .optional(),
  offer: z
    .string()
    .trim()
    .max(300, "Ưu đãi tối đa 300 ký tự.")
    .optional(),
  /** Đặc điểm sản phẩm đã được người dùng xác nhận. AI chỉ được dùng danh sách này. */
  facts: z
    .array(
      z
        .string()
        .trim()
        .min(1, "Đặc điểm không được để trống.")
        .max(300, "Mỗi đặc điểm tối đa 300 ký tự."),
    )
    .max(20, "Tối đa 20 đặc điểm sản phẩm.")
    .default([]),
});
export type ProductInput = z.output<typeof ProductInputSchema>;

export interface Product extends ProductInput {
  id: string;
  workspaceId: string;
  createdAt: string;
}

/* ---------- Kịch bản (SCR) ---------- */

export const SceneSchema = z.object({
  index: z.number().int("Thứ tự cảnh phải là số nguyên.").nonnegative("Thứ tự cảnh không được âm."),
  /** Lời đọc của cảnh. */
  narration: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập lời đọc cho cảnh.")
    .max(400, "Lời đọc tối đa 400 ký tự."),
  /** Chữ hiện trên màn hình (tùy chọn). */
  onScreenText: z
    .string()
    .trim()
    .max(120, "Chữ trên màn hình tối đa 120 ký tự.")
    .optional(),
});
export type Scene = z.output<typeof SceneSchema>;

export const ScriptSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập tiêu đề kịch bản.")
    .max(120, "Tiêu đề kịch bản tối đa 120 ký tự."),
  scenes: z
    .array(SceneSchema)
    .min(1, "Kịch bản cần có ít nhất 1 cảnh.")
    .max(12, "Kịch bản tối đa 12 cảnh."),
});
export type Script = z.output<typeof ScriptSchema>;

export const ScriptListSchema = z
  .array(ScriptSchema)
  .min(1, "Cần ít nhất 1 phương án kịch bản.")
  .max(5, "Tối đa 5 phương án kịch bản.");

export type JobStatus = "waiting" | "active" | "completed" | "failed" | "unknown";

/** Gạch đầu dòng trạng thái đăng bài: mỗi kênh một bản ghi riêng (làm ở giai đoạn sau). */
export type PublishStatus =
  | "scheduled"
  | "uploading"
  | "processing"
  | "published"
  | "failed"
  | "needs_reconnect"
  | "unknown";
