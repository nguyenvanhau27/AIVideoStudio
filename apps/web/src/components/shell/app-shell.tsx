"use client";

import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CheckCircle2,
  Home,
  Package,
  Plus,
  Sparkles,
  User,
} from "lucide-react";
import { useAppToasts } from "@/lib/app-toasts";
import { cn } from "@/lib/cn";
import { dataClient } from "@/lib/data-client";
import { UserMenu } from "./user-menu";

interface NavItem {
  label: string;
  mobileLabel?: string;
  href: string;
  icon: typeof Home;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Tổng quan", href: "/dashboard", icon: Home },
  { label: "Duyệt video", href: "/review", icon: CheckCircle2 },
  { label: "Tạo video", href: "/studio", icon: Plus },
  { label: "Sản phẩm", href: "/products", icon: Package },
  { label: "Tài khoản", mobileLabel: "Tôi", href: "/account", icon: User },
];

const PAGE_TITLES: Array<{ prefix: string; title: string }> = [
  { prefix: "/dashboard", title: "Tổng quan" },
  { prefix: "/review", title: "Duyệt video" },
  { prefix: "/studio", title: "Tạo video" },
  { prefix: "/products", title: "Sản phẩm" },
  { prefix: "/account", title: "Tài khoản" },
];

function getPageTitle(pathname: string): string {
  const matched = PAGE_TITLES.find((item) => pathname.startsWith(item.prefix));
  return matched ? matched.title : "AdStudio VN";
}

export function AppShell({
  children,
  remainingCredits = 3,
}: {
  children: ReactNode;
  remainingCredits?: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const toasts = useAppToasts();
  const pageTitle = getPageTitle(pathname);

  useEffect(() => {
    const activeStudioId = pathname.startsWith("/studio/")
      ? pathname.slice("/studio/".length).split("/")[0]
      : undefined;

    const timer = setInterval(() => {
      void dataClient
        .advanceBackgroundRenders(activeStudioId)
        .then((completedList) => {
          for (const item of completedList) {
            toasts.renderCompleted(item.productName, () => {
              router.push(`/review/${item.id}`);
            });
          }
        });
    }, 2500);

    return () => clearInterval(timer);
  }, [pathname, router, toasts]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex h-16 items-center px-5">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2.5 text-h3 text-slate-900"
          >
            <span
              className="flex h-8 w-8 items-center justify-center rounded-md bg-primary-50 text-primary-600"
              aria-hidden="true"
            >
              <Sparkles className="h-4 w-4" />
            </span>
            <span>AdStudio VN</span>
          </Link>
        </div>

        <nav
          aria-label="Menu chính"
          className="flex flex-1 flex-col gap-1 px-3 py-4"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-10 items-center gap-3 rounded-md px-3 py-2 text-label transition-colors",
                  active
                    ? "bg-primary-50 text-primary-600"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col pb-20 lg:pb-0">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 md:px-8">
          <div className="flex items-center gap-2">
            <Link
              href="/dashboard"
              className="text-h3 text-slate-900 lg:hidden"
            >
              AdStudio VN
            </Link>
            <h1 className="hidden text-h3 text-slate-900 lg:block">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-50 px-3 py-1 text-caption text-primary-600">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Còn {remainingCredits} lượt</span>
            </span>

            <UserMenu remainingCredits={remainingCredits} maxCredits={3} />
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:px-8 md:py-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Điều hướng di động"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-slate-200 bg-white lg:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex min-h-14 flex-col items-center justify-center gap-1 px-1 py-1.5 text-caption transition-colors",
                active
                  ? "text-primary-600"
                  : "text-slate-500 hover:text-slate-900",
              )}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="truncate">{item.mobileLabel ?? item.label}</span>
              {active ? (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0.5 h-0.5 w-6 rounded-full bg-primary-600"
                />
              ) : null}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}