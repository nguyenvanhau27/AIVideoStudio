export function formatVnd(amount?: number | null): string {
  if (amount == null || Number.isNaN(amount)) {
    return "Chưa đặt giá";
  }
  return `${new Intl.NumberFormat("vi-VN").format(amount)} đ`;
}

export function formatDurationSec(seconds?: number | null): string {
  if (!seconds || seconds <= 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function isPreviewStateAllowed(): boolean {
  return process.env.NODE_ENV !== "production";
}