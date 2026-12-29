"use client";

import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, CircleX, Info, Loader2, X } from "lucide-react";
import { cn } from "@/lib/cn";

export type AlertTone = "info" | "success" | "warning" | "danger";

const alertStyles: Record<
  AlertTone,
  { wrap: string; title: string; icon: typeof Info }
> = {
  info: {
    wrap: "bg-info-bg border-info/30 text-info-text",
    title: "text-info-text",
    icon: Info,
  },
  success: {
    wrap: "bg-success-bg border-success/30 text-success",
    title: "text-success",
    icon: CheckCircle2,
  },
  warning: {
    wrap: "bg-warning-bg border-warning/30 text-warning-text",
    title: "text-warning-text",
    icon: AlertTriangle,
  },
  danger: {
    wrap: "bg-danger-bg border-danger/30 text-danger",
    title: "text-danger",
    icon: CircleX,
  },
};

export interface AlertProps {
  tone?: AlertTone;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  onClose?: () => void;
  className?: string;
}

export function Alert({
  tone = "info",
  title,
  children,
  action,
  onClose,
  className,
}: AlertProps) {
  const style = alertStyles[tone];
  const Icon = style.icon;

  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-3 rounded-md border px-4 py-3",
        style.wrap,
        className,
      )}
    >
      <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className={cn("text-label", style.title)}>{title}</p>
        {children ? <div className="mt-1 text-body text-slate-600">{children}</div> : null}
        {action ? <div className="mt-2">{action}</div> : null}
      </div>
      {onClose ? (
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng thông báo"
          className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-sm text-slate-500 hover:text-slate-900 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      ) : null}
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <Loader2
      className={cn("h-5 w-5 animate-spin text-primary-600", className)}
      aria-label="Đang tải"
    />
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-md bg-slate-200", className)}
    />
  );
}

export function Progress({ value }: { value: number }) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-2 w-full overflow-hidden rounded-full bg-slate-200"
    >
      <div
        className="h-full rounded-full bg-primary-600 transition-all"
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
