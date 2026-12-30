"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const HIDDEN_PREFIXES = [
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/dashboard",
  "/account",
  "/product",
  "/studio",
  "/review"
];

export function AppHeader() {
  const pathname = usePathname();
  if (
    pathname === "/" ||
    HIDDEN_PREFIXES.some((prefix) => pathname.startsWith(prefix))
  ) {
    return null;
  }

  return (
    <header className="border-b border-slate-200 bg-white">
      <nav className="mx-auto flex max-w-4xl items-center gap-6 p-4">
        <Link href="/" className="text-label text-slate-900">
          AI Video Studio
        </Link>
        <Link href="/products" className="text-body text-slate-600 hover:text-slate-900">
          Sản phẩm
        </Link>
        <Link href="/studio" className="text-body text-slate-600 hover:text-slate-900">
          Tạo video
        </Link>
        <Link href="/review" className="text-body text-slate-600 hover:text-slate-900">
          Duyệt video
        </Link>
      </nav>
    </header>
  );
}
