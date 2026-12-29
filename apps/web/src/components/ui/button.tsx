"use client";

import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const variantClasses: Record<ButtonVariant, string> = {
  primary: "bg-primary-600 hover:bg-primary-700 text-white border border-transparent",
  secondary: "bg-slate-100 hover:bg-slate-200 text-slate-900 border border-transparent",
  outline: "bg-transparent hover:bg-slate-50 text-slate-900 border border-slate-300",
  ghost: "bg-transparent hover:bg-primary-50 text-primary-600 border border-transparent",
  danger: "bg-danger hover:bg-danger-hover text-white border border-transparent",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "min-h-11 md:min-h-8 px-3 gap-2",
  md: "min-h-11 md:min-h-10 px-4 gap-2",
  lg: "min-h-12 px-5 gap-2",
};

export function getButtonClassName({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
}) {
  return cn(
    "inline-flex items-center justify-center rounded-md text-button transition-colors cursor-pointer",
    "disabled:bg-slate-200 disabled:text-slate-400 disabled:border-transparent disabled:cursor-not-allowed",
    variantClasses[variant],
    sizeClasses[size],
    fullWidth && "w-full",
    className,
  );
}

export interface ButtonProps extends ComponentPropsWithoutRef<"button"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  loading?: boolean;
  icon?: ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  fullWidth = false,
  loading = false,
  icon,
  disabled,
  className,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={getButtonClassName({ variant, size, fullWidth, className })}
      {...props}
    >
      {loading ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
          <span>Đang xử lý...</span>
        </>
      ) : (
        <>
          {icon ? <span className="shrink-0" aria-hidden="true">{icon}</span> : null}
          <span>{children}</span>
        </>
      )}
    </button>
  );
}

export interface LinkButtonProps extends ComponentPropsWithoutRef<typeof Link> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  loading?: boolean;
  icon?: ReactNode;
}

export function LinkButton({
  variant = "primary",
  size = "md",
  fullWidth = false,
  loading = false,
  icon,
  className,
  children,
  ...props
}: LinkButtonProps) {
  return (
    <Link
      className={getButtonClassName({ variant, size, fullWidth, className })}
      {...props}
    >
      {loading ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
          <span>Đang xử lý...</span>
        </>
      ) : (
        <>
          {icon ? <span className="shrink-0" aria-hidden="true">{icon}</span> : null}
          <span>{children}</span>
        </>
      )}
    </Link>
  );
}
