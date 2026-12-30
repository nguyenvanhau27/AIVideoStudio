"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  LogOut,
  Sparkles,
  Store,
  User,
} from "lucide-react";
import { ConfirmDialog } from "@/components/ui";
import { cn } from "@/lib/cn";
import { dataClient } from "@/lib/data-client";
import type { UserSession } from "@/lib/types";

export function UserMenu({
  remainingCredits = 3,
  maxCredits = 3,
}: {
  remainingCredits?: number;
  maxCredits?: number;
}) {
  const router = useRouter();
  const menuRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const [open, setOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [session, setSession] = useState<UserSession | null>(null);

  useEffect(() => {
    let active = true;
    void dataClient.getSession().then((current) => {
      if (active) setSession(current);
    });
    return () => {
      active = false;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    function handleClickOutside(event: MouseEvent) {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  async function handleConfirmLogout() {
    setLogoutOpen(false);
    setOpen(false);
    await dataClient.logout();
    router.push("/login");
  }

  const displayName = session?.displayName ?? "Nguyễn Thị Lan";
  const email = session?.email ?? "lan.nguyen@email.com";
  const workspaceName = session?.workspaceName ?? "Cửa hàng Hoa Mai";
  const initials = displayName
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div ref={menuRef} className="relative">
      {/* Desktop Trigger Button (Closed / Open / Keyboard focus) */}
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Menu tài khoản người dùng"
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "hidden min-h-10 items-center gap-2.5 rounded-lg border px-2.5 py-1.5 text-left transition-colors cursor-pointer md:inline-flex",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2",
          open
            ? "border-primary-600 bg-primary-50/60"
            : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50",
        )}
      >
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-600 text-caption text-white">
          {initials || <User className="h-4 w-4" aria-hidden="true" />}
        </span>
        <span className="max-w-32 truncate text-label text-slate-900">
          {displayName}
        </span>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-slate-500 transition-transform",
            open && "rotate-180 text-primary-600",
          )}
          aria-hidden="true"
        />
      </button>

      {/* Mobile Header Trigger Button -> /account (Mobile · Tôi) */}
      <Link
        href="/account"
        aria-label="Tài khoản của tôi"
        className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-primary-50 text-primary-600 hover:bg-primary-600 hover:text-white transition-colors md:hidden"
      >
        <span className="text-label">
          {initials || <User className="h-4 w-4" aria-hidden="true" />}
        </span>
      </Link>

      {/* Desktop Dropdown Menu (State=Open / Hover profile / Hover AI usage / Hover store / Hover sign out) */}
      {open ? (
        <div
          role="menu"
          aria-label="Tùy chọn tài khoản"
          className="absolute right-0 z-40 mt-2 hidden w-72 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg md:block"
        >
          {/* User Info Header */}
          <div className="border-b border-slate-200 px-4 py-3">
            <p className="truncate text-label text-slate-900">{displayName}</p>
            <p className="truncate text-caption text-slate-500">{email}</p>
            <p className="mt-1 truncate text-caption text-primary-600">
              {workspaceName}
            </p>
          </div>

          {/* Menu Items */}
          <div className="p-1.5">
            <Link
              href="/account"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex min-h-10 items-center gap-3 rounded-lg px-3 py-2 text-body text-slate-900 transition-colors hover:bg-slate-100 focus-visible:bg-slate-100 focus-visible:outline-none"
            >
              <User className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
              <span>Hồ sơ cá nhân</span>
            </Link>

            <Link
              href="/account?state=workspace"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex min-h-10 items-center justify-between gap-3 rounded-lg px-3 py-2 text-body text-slate-900 transition-colors hover:bg-slate-100 focus-visible:bg-slate-100 focus-visible:outline-none"
            >
              <span className="flex items-center gap-3">
                <Sparkles
                  className="h-4 w-4 shrink-0 text-primary-600"
                  aria-hidden="true"
                />
                <span>Lượt dùng AI</span>
              </span>
              <span className="rounded-full bg-primary-50 px-2 py-0.5 text-caption text-primary-600">
                {remainingCredits}/{maxCredits}
              </span>
            </Link>

            <Link
              href="/account?state=workspace"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex min-h-10 items-center gap-3 rounded-lg px-3 py-2 text-body text-slate-900 transition-colors hover:bg-slate-100 focus-visible:bg-slate-100 focus-visible:outline-none"
            >
              <Store
                className="h-4 w-4 shrink-0 text-slate-500"
                aria-hidden="true"
              />
              <span className="truncate">Cửa hàng & Không gian</span>
            </Link>
          </div>

          {/* Sign Out */}
          <div className="border-t border-slate-200 p-1.5">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                setLogoutOpen(true);
              }}
              className="flex min-h-10 w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-body text-danger transition-colors hover:bg-danger-bg focus-visible:bg-danger-bg focus-visible:outline-none cursor-pointer"
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Đăng xuất</span>
            </button>
          </div>
        </div>
      ) : null}

      {/* Dialog · Đăng xuất */}
      <ConfirmDialog
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        onConfirm={() => {
          void handleConfirmLogout();
        }}
        title="Đăng xuất?"
        description="Bạn sẽ cần đăng nhập lại để tiếp tục quản lý sản phẩm và video."
        confirmLabel="Đăng xuất"
        tone="danger"
      />
    </div>
  );
}