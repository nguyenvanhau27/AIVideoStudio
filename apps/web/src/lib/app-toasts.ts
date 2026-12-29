"use client";

import { useMemo } from "react";
import { useToast } from "@/components/ui";

export function useAppToasts() {
  const toast = useToast();

  return useMemo(
    () => ({
      /** T01: Đã lưu (S07, S08, S11, S15, S16) */
      saved: (text?: string) =>
        toast({ tone: "success", title: "Đã lưu", text }),

      /** T02: Đã tải ảnh lên (S08 - thành công hoặc cảnh báo khi có ảnh lỗi) */
      uploadedAssets: (uploadedCount: number, totalCount: number) => {
        if (uploadedCount < totalCount) {
          toast({
            tone: "warning",
            title: "Đã tải ảnh lên",
            text: `${uploadedCount}/${totalCount} ảnh hợp lệ đã được lưu.`,
          });
        } else {
          toast({
            tone: "success",
            title: "Đã tải ảnh lên",
            text: `Đã tải lên ${uploadedCount} ảnh sản phẩm.`,
          });
        }
      },

      /** T03: Kịch bản đã sẵn sàng (S10) */
      scriptReady: () =>
        toast({
          tone: "success",
          title: "Kịch bản đã sẵn sàng",
          text: "3 phương án kịch bản tiếng Việt đã được tạo.",
        }),

      /** T04: Đã đưa vào hàng đợi dựng + nút "Xem tiến trình" (S11, S12) */
      renderQueued: (onViewProgress: () => void) =>
        toast({
          tone: "info",
          title: "Đã đưa vào hàng đợi dựng",
          text: "Video đang được xử lý ở nền.",
          action: { label: "Xem tiến trình", onClick: onViewProgress },
        }),

      /** T05: Dựng xong + nút "Xem và duyệt" (Mọi màn hình khi ở trang khác) */
      renderCompleted: (productName: string, onReview: () => void) =>
        toast({
          tone: "success",
          title: "Dựng xong",
          text: `Video cho "${productName}" đã sẵn sàng.`,
          action: { label: "Xem và duyệt", onClick: onReview },
        }),

      /** T06: Đã duyệt video (S13) */
      videoApproved: () =>
        toast({
          tone: "success",
          title: "Đã duyệt video",
          text: "Bạn có thể tải video về máy ngay bây giờ.",
        }),

      /** T07: Đã sao chép (S13, dialog D17) */
      copied: (label = "Đã sao chép") =>
        toast({ tone: "info", title: label }),

      /** T08: Đã xóa (S06, S08, S14) */
      deleted: (text?: string) =>
        toast({ tone: "info", title: "Đã xóa", text }),

      /** T09: Lỗi mạng hoặc máy chủ + nút "Thử lại" (Mọi màn hình) */
      networkError: (onRetry: () => void, text = "Không thể kết nối đến máy chủ.") =>
        toast({
          tone: "danger",
          title: "Lỗi kết nối",
          text,
          action: { label: "Thử lại", onClick: onRetry },
        }),
    }),
    [toast],
  );
}
