"use client";

import { useId, useState, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { Check, CircleX, Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/cn";

export interface InputProps extends ComponentPropsWithoutRef<"input"> {
  label?: string;
  helper?: string;
  error?: string;
  leftIcon?: ReactNode;
}

export function Input({
  label,
  helper,
  error,
  required,
  leftIcon,
  id,
  className,
  disabled,
  ...props
}: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const messageId = `${inputId}-desc`;
  const hasError = Boolean(error);

  return (
    <div className="flex flex-col gap-2">
      {label ? (
        <label htmlFor={inputId} className="text-label text-slate-900">
          {label}
          {required ? (
            <span className="ml-1 text-danger" aria-hidden="true">
              *
            </span>
          ) : null}
        </label>
      ) : null}

      <div className="relative flex items-center">
        {leftIcon ? (
          <span
            className={cn(
              "pointer-events-none absolute left-3 flex items-center",
              hasError ? "text-danger" : "text-slate-500",
            )}
            aria-hidden="true"
          >
            {leftIcon}
          </span>
        ) : null}

        <input
          id={inputId}
          required={required}
          disabled={disabled}
          aria-invalid={hasError || undefined}
          aria-describedby={error || helper ? messageId : undefined}
          className={cn(
            "h-12 md:h-10 w-full rounded-md border bg-white px-3 text-body text-slate-900 placeholder:text-slate-400 transition-colors",
            Boolean(leftIcon) && "pl-10",
            hasError
              ? "border-danger pr-10 focus:outline-none focus:ring-2 focus:ring-danger/20"
              : "border-slate-300 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/20",
            disabled && "bg-slate-50 text-slate-400 cursor-not-allowed",
            className,
          )}
          {...props}
        />

        {hasError ? (
          <CircleX
            className="pointer-events-none absolute right-3 h-4 w-4 text-danger"
            aria-hidden="true"
          />
        ) : null}
      </div>

      {error ? (
        <p id={messageId} className="text-caption text-danger">
          {error}
        </p>
      ) : helper ? (
        <p id={messageId} className="text-caption text-slate-500">
          {helper}
        </p>
      ) : null}
    </div>
  );
}

export interface PasswordInputProps extends Omit<InputProps, "type"> {}

export function PasswordInput({
  label,
  helper,
  error,
  required,
  id,
  className,
  disabled,
  ...props
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const messageId = `${inputId}-desc`;
  const hasError = Boolean(error);

  return (
    <div className="flex flex-col gap-2">
      {label ? (
        <label htmlFor={inputId} className="text-label text-slate-900">
          {label}
          {required ? (
            <span className="ml-1 text-danger" aria-hidden="true">
              *
            </span>
          ) : null}
        </label>
      ) : null}

      <div className="relative flex items-center">
        <input
          id={inputId}
          type={visible ? "text" : "password"}
          required={required}
          disabled={disabled}
          aria-invalid={hasError || undefined}
          aria-describedby={error || helper ? messageId : undefined}
          className={cn(
            "h-12 md:h-10 w-full rounded-md border bg-white pl-3 pr-11 text-body text-slate-900 placeholder:text-slate-400 transition-colors",
            hasError
              ? "border-danger focus:outline-none focus:ring-2 focus:ring-danger/20"
              : "border-slate-300 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/20",
            disabled && "bg-slate-50 text-slate-400 cursor-not-allowed",
            className,
          )}
          {...props}
        />

        <button
          type="button"
          disabled={disabled}
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
          className={cn(
            "absolute right-0 flex min-h-11 min-w-11 items-center justify-center rounded-md cursor-pointer",
            hasError ? "text-danger" : "text-slate-500 hover:text-slate-900",
          )}
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>

      {error ? (
        <p id={messageId} className="text-caption text-danger">
          {error}
        </p>
      ) : helper ? (
        <p id={messageId} className="text-caption text-slate-500">
          {helper}
        </p>
      ) : null}
    </div>
  );
}

export interface CheckboxProps extends Omit<ComponentPropsWithoutRef<"input">, "type"> {
  label: ReactNode;
  error?: string;
}

export function Checkbox({ label, error, id, className, ...props }: CheckboxProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <div className="flex flex-col gap-1">
      <label
        htmlFor={inputId}
        className={cn("inline-flex min-h-11 md:min-h-6 items-center gap-2 cursor-pointer", className)}
      >
        <span className="relative inline-flex h-5 w-5 shrink-0 items-center justify-center">
          <input
            id={inputId}
            type="checkbox"
            aria-invalid={Boolean(error) || undefined}
            className="peer h-5 w-5 appearance-none rounded-sm border border-slate-300 bg-white checked:border-primary-600 checked:bg-primary-600 cursor-pointer"
            {...props}
          />
          <Check
            className="pointer-events-none absolute h-3.5 w-3.5 text-white opacity-0 peer-checked:opacity-100"
            aria-hidden="true"
          />
        </span>
        <span className="text-body text-slate-600">{label}</span>
      </label>

      {error ? <p className="text-caption text-danger">{error}</p> : null}
    </div>
  );
}

function scorePassword(password: string): 0 | 1 | 2 | 3 {
  if (!password) return 0;
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Za-z]/.test(password) && /\d/.test(password)) score += 1;
  if (password.length >= 12 || /[^A-Za-z0-9]/.test(password)) score += 1;
  return Math.max(1, Math.min(3, score)) as 1 | 2 | 3;
}

export function StrengthMeter({ password }: { password: string }) {
  const level = scorePassword(password);
  const meta = {
    0: { text: "", textClass: "", barClass: "bg-slate-200" },
    1: { text: "Yếu", textClass: "text-danger", barClass: "bg-danger" },
    2: { text: "Trung bình", textClass: "text-warning-text", barClass: "bg-warning" },
    3: { text: "Mạnh", textClass: "text-success", barClass: "bg-success" },
  }[level];

  return (
    <div className="flex flex-col gap-1" aria-live="polite">
      <div className="grid grid-cols-3 gap-2">
        {[1, 2, 3].map((step) => (
          <div
            key={step}
            className={cn(
              "h-1 rounded-full transition-colors",
              level >= step ? meta.barClass : "bg-slate-200",
            )}
          />
        ))}
      </div>
      {meta.text ? <p className={cn("text-caption", meta.textClass)}>{meta.text}</p> : null}
    </div>
  );
}
