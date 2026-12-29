import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface CardProps extends ComponentPropsWithoutRef<"div"> {
  interactive?: boolean;
}

export function Card({
  interactive = false,
  className,
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "rounded-lg border border-slate-200 bg-white p-4 shadow-sm",
        interactive &&
          "cursor-pointer transition-shadow hover:border-slate-300 hover:shadow-md",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export type BadgeTone = "neutral" | "primary" | "success" | "warning" | "danger" | "info";

const badgeToneClasses: Record<BadgeTone, string> = {
  neutral: "bg-slate-100 text-slate-600",
  primary: "bg-primary-50 text-primary-600",
  success: "bg-success-bg text-success",
  warning: "bg-warning-bg text-warning-text",
  danger: "bg-danger-bg text-danger",
  info: "bg-info-bg text-info-text",
};

export interface BadgeProps extends ComponentPropsWithoutRef<"span"> {
  tone?: BadgeTone;
}

export function Badge({
  tone = "neutral",
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-caption whitespace-nowrap",
        badgeToneClasses[tone],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}

const statusMap: Record<string, { label: string; tone: BadgeTone }> = {
  draft: { label: "Bản nháp", tone: "neutral" },
  queued: { label: "Đang chờ", tone: "info" },
  processing: { label: "Đang xử lý", tone: "info" },
  rendering: { label: "Đang dựng video", tone: "info" },
  review: { label: "Chờ duyệt", tone: "warning" },
  ready: { label: "Sẵn sàng", tone: "success" },
  approved: { label: "Đã duyệt", tone: "success" },
  completed: { label: "Hoàn thành", tone: "success" },
  failed: { label: "Thất bại", tone: "danger" },
  rejected: { label: "Cần chỉnh sửa", tone: "danger" },
};

export function StatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  const mapped = statusMap[normalized] ?? { label: status, tone: "neutral" as const };
  return <Badge tone={mapped.tone}>{mapped.label}</Badge>;
}

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  text?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  text,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-lg border border-slate-200 bg-white px-6 py-12 text-center",
        className,
      )}
    >
      {icon ? (
        <div
          className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary-50 text-primary-600"
          aria-hidden="true"
        >
          {icon}
        </div>
      ) : null}
      <h3 className="text-h3 text-slate-900">{title}</h3>
      {text ? <p className="mt-2 max-w-md text-body text-slate-600">{text}</p> : null}
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}
