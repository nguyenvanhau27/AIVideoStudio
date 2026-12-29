"use client";

import { useId, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  helper?: string;
  error?: string;
}

export function Textarea({
  label,
  helper,
  error,
  required,
  id,
  className,
  maxLength,
  value,
  ...rest
}: TextareaProps) {
  const generatedId = useId();
  const textareaId = id ?? generatedId;
  const helperId = `${textareaId}-helper`;
  const errorId = `${textareaId}-error`;
  const currentLength = typeof value === "string" ? value.length : 0;

  return (
    <div className="flex flex-col gap-1.5">
      {label ? (
        <div className="flex items-center justify-between gap-2">
          <label htmlFor={textareaId} className="text-label text-slate-900">
            {label}
            {required ? (
              <span className="ml-1 text-danger" aria-hidden="true">
                *
              </span>
            ) : null}
          </label>
          {typeof maxLength === "number" ? (
            <span className="text-caption text-slate-500">
              {currentLength}/{maxLength}
            </span>
          ) : null}
        </div>
      ) : null}

      <textarea
        id={textareaId}
        required={required}
        maxLength={maxLength}
        value={value}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : helper ? helperId : undefined}
        className={cn(
          "w-full rounded-md border bg-white px-3 py-2.5 text-body text-slate-900 placeholder:text-slate-500 transition-colors",
          "focus:outline-none focus:ring-2 focus:ring-primary-600/25",
          "disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500",
          error
            ? "border-danger focus:border-danger focus:ring-danger/20"
            : "border-slate-300 focus:border-primary-600",
          className,
        )}
        {...rest}
      />

      {error ? (
        <p id={errorId} role="alert" className="text-caption text-danger">
          {error}
        </p>
      ) : helper ? (
        <p id={helperId} className="text-caption text-slate-500">
          {helper}
        </p>
      ) : null}
    </div>
  );
}
