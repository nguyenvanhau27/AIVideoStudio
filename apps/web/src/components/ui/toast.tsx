"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AlertTriangle, CheckCircle2, CircleX, Info, X } from "lucide-react";
import { cn } from "@/lib/cn";
import type { AlertTone } from "./feedback";

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastOptions {
  tone?: AlertTone;
  title: string;
  text?: string;
  action?: ToastAction;
  duration?: number;
}

interface ToastItem extends ToastOptions {
  id: string;
  tone: AlertTone;
}

type ToastFn = (options: ToastOptions) => void;

const ToastContext = createContext<ToastFn | null>(null);

const toastToneStyles: Record<
  AlertTone,
  { border: string; iconClass: string; actionClass: string; icon: typeof Info }
> = {
  info: {
    border: "border-l-info",
    iconClass: "text-info",
    actionClass: "text-primary-600 hover:text-primary-700",
    icon: Info,
  },
  success: {
    border: "border-l-success",
    iconClass: "text-success",
    actionClass: "text-primary-600 hover:text-primary-700",
    icon: CheckCircle2,
  },
  warning: {
    border: "border-l-warning",
    iconClass: "text-warning",
    actionClass: "text-primary-600 hover:text-primary-700",
    icon: AlertTriangle,
  },
  danger: {
    border: "border-l-danger",
    iconClass: "text-danger",
    actionClass: "text-danger hover:text-danger-hover",
    icon: CircleX,
  },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback<ToastFn>(
    ({ tone = "info", title, text, action, duration = 4000 }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setItems((prev) => [...prev, { id, tone, title, text, action, duration }]);

      if (duration > 0) {
        const timer = setTimeout(() => {
          dismiss(id);
        }, duration);
        timersRef.current.set(id, timer);
      }
    },
    [dismiss],
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div
        aria-live="polite"
        aria-relevant="additions removals"
        className="pointer-events-none fixed inset-x-4 top-4 z-50 flex flex-col gap-3 md:left-auto md:right-6 md:top-6 md:w-96"
      >
        {items.map((item) => {
          const style = toastToneStyles[item.tone];
          const Icon = style.icon;

          return (
            <div
              key={item.id}
              role={item.tone === "danger" ? "alert" : "status"}
              className={cn(
                "pointer-events-auto flex items-start gap-3 rounded-lg border border-slate-200 border-l-4 bg-white p-4 shadow-lg",
                style.border,
              )}
            >
              <Icon
                className={cn("mt-0.5 h-5 w-5 shrink-0", style.iconClass)}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <p className="text-label text-slate-900">{item.title}</p>
                {item.text ? (
                  <p className="mt-1 text-body text-slate-600">{item.text}</p>
                ) : null}
                {item.action ? (
                  <button
                    type="button"
                    onClick={() => {
                      item.action?.onClick();
                      dismiss(item.id);
                    }}
                    className={cn(
                      "mt-2 inline-flex min-h-8 items-center text-label underline-offset-4 hover:underline cursor-pointer",
                      style.actionClass,
                    )}
                  >
                    {item.action.label}
                  </button>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                aria-label="Đóng thông báo"
                className="-mr-2 -mt-1 inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer md:min-h-8 md:min-w-8"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastFn {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast phải được dùng bên trong ToastProvider.");
  }
  return ctx;
}
