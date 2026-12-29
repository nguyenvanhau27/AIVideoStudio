"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ChevronRight,
  Download,
  Megaphone,
  Menu,
  Play,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import { Card, LinkButton } from "@/components/ui";

const HOW_IT_WORKS_STEPS = [
  {
    step: "1",
    title: "Tải ảnh sản phẩm",
    description: "Chọn ảnh muốn dùng cho quảng cáo.",
  },
  {
    step: "2",
    title: "AI viết kịch bản",
    description: "AI soạn lời thoại tiếng Việt từ ảnh.",
  },
  {
    step: "3",
    title: "Duyệt và tải video",
    description: "Xem lại video rồi tải về máy.",
  },
];

const FEATURES = [
  {
    title: "Kịch bản tiếng Việt",
    description: "Lời thoại phù hợp với sản phẩm.",
    icon: Sparkles,
  },
  {
    title: "Video dọc 9:16",
    description: "Định dạng toàn màn hình trên điện thoại.",
    icon: Smartphone,
  },
  {
    title: "Giọng đọc tự nhiên",
    description: "Thêm lời thuyết minh cho video.",
    icon: Volume2,
  },
  {
    title: "Tải về và đăng lên TikTok, Reels, Shorts",
    description: "Một video, sẵn sàng cho ba kênh.",
    icon: Download,
  },
];

export function LandingView() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 md:px-6">
          <div className="flex items-center gap-8">
            <Link
              href="/"
              className="inline-flex min-h-11 items-center gap-2 text-h3 text-slate-900 md:min-h-8"
            >
              <span
                className="flex h-8 w-8 items-center justify-center rounded-md bg-primary-50 text-primary-600"
                aria-hidden="true"
              >
                <Megaphone className="h-4 w-4" />
              </span>
              <span>AdStudio VN</span>
            </Link>

            <nav aria-label="Điều hướng chính" className="hidden items-center gap-6 md:flex">
              <a
                href="#tinh-nang"
                className="text-body text-slate-600 hover:text-slate-900"
              >
                Tính năng
              </a>
              <a
                href="#cach-hoat-dong"
                className="text-body text-slate-600 hover:text-slate-900"
              >
                Cách hoạt động
              </a>
            </nav>
          </div>

          <div className="hidden items-center gap-3 md:flex">
            <LinkButton href="/login" variant="ghost" size="md">
              Đăng nhập
            </LinkButton>
            <LinkButton href="/register" variant="secondary" size="md">
              Đăng ký
            </LinkButton>
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Mở menu"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-slate-900 hover:bg-slate-100 cursor-pointer md:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </header>

      {menuOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menu điều hướng"
          className="fixed inset-0 z-50 flex flex-col justify-between bg-white md:hidden"
        >
          <div>
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
              <Link
                href="/"
                onClick={() => setMenuOpen(false)}
                className="inline-flex min-h-11 items-center gap-2 text-h3 text-slate-900"
              >
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-md bg-primary-50 text-primary-600"
                  aria-hidden="true"
                >
                  <Megaphone className="h-4 w-4" />
                </span>
                <span>AdStudio VN</span>
              </Link>

              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Đóng menu"
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-slate-900 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <nav aria-label="Điều hướng di động" className="divide-y divide-slate-200 px-4">
              <a
                href="#tinh-nang"
                onClick={() => setMenuOpen(false)}
                className="flex min-h-14 items-center justify-between text-h3 text-slate-900"
              >
                <span>Tính năng</span>
                <ChevronRight className="h-5 w-5 text-slate-500" aria-hidden="true" />
              </a>
              <a
                href="#cach-hoat-dong"
                onClick={() => setMenuOpen(false)}
                className="flex min-h-14 items-center justify-between text-h3 text-slate-900"
              >
                <span>Cách hoạt động</span>
                <ChevronRight className="h-5 w-5 text-slate-500" aria-hidden="true" />
              </a>
            </nav>
          </div>

          <div className="flex flex-col gap-3 border-t border-slate-200 p-4">
            <LinkButton
              href="/login"
              variant="ghost"
              size="lg"
              fullWidth
              onClick={() => setMenuOpen(false)}
            >
              Đăng nhập
            </LinkButton>
            <LinkButton
              href="/register"
              variant="secondary"
              size="lg"
              fullWidth
              onClick={() => setMenuOpen(false)}
            >
              Đăng ký
            </LinkButton>
          </div>
        </div>
      ) : null}

      <main>
        <section className="mx-auto max-w-6xl px-4 py-12 md:grid md:grid-cols-2 md:items-center md:gap-12 md:px-6 md:py-16">
          <div className="flex flex-col gap-4">
            <h1 className="text-display text-slate-900">
              Biến ảnh sản phẩm thành video quảng cáo trong vài phút
            </h1>
            <p className="max-w-md text-body-lg text-slate-600">
              Tự viết kịch bản tiếng Việt, tự dựng video dọc 9:16. Bạn chỉ cần
              duyệt và tải về.
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <LinkButton href="/register" variant="primary" size="md">
                Bắt đầu ngay
              </LinkButton>
              <LinkButton href="#video-mau" variant="outline" size="md">
                Xem video mẫu
              </LinkButton>
            </div>
          </div>

          <div
            id="video-mau"
            className="mt-8 rounded-xl bg-slate-50 p-6 shadow-sm md:mt-0 md:p-8"
          >
            <div className="mb-4 flex items-center justify-center gap-2 text-caption">
              <span className="text-label text-primary-600">Video mẫu</span>
              <span className="text-slate-500">9:16</span>
            </div>

            <div className="mx-auto flex aspect-[9/16] max-w-60 flex-col justify-between overflow-hidden rounded-xl border-4 border-slate-900 bg-slate-900 shadow-lg">
              <div className="relative flex flex-1 items-center justify-center bg-warning-bg p-6">
                <ShoppingBag
                  className="h-28 w-28 text-slate-600"
                  strokeWidth={1.25}
                  aria-hidden="true"
                />
                <span
                  className="absolute flex h-12 w-12 items-center justify-center rounded-full bg-slate-900 text-white shadow-md"
                  aria-hidden="true"
                >
                  <Play className="h-5 w-5 fill-current" />
                </span>
              </div>

              <div className="bg-slate-900 p-4 text-white">
                <p className="text-label text-white">Túi tote canvas</p>
                <p className="mt-1 text-caption text-slate-300">
                  Gọn nhẹ cho mọi ngày.
                </p>
                <div className="mt-3 h-1 w-full rounded-full bg-slate-600" />
              </div>
            </div>
          </div>
        </section>

        <section
          id="cach-hoat-dong"
          className="mx-auto max-w-6xl px-4 py-12 md:px-6"
        >
          <h2 className="text-h2 text-slate-900">Cách hoạt động</h2>

          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
            {HOW_IT_WORKS_STEPS.map((item) => (
              <Card key={item.step} className="flex flex-col gap-2 p-6">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-h3 text-slate-900">{item.title}</h3>
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-50 text-caption text-primary-600">
                    {item.step}
                  </span>
                </div>
                <p className="text-body text-slate-600">{item.description}</p>
              </Card>
            ))}
          </div>
        </section>

        <section
          id="tinh-nang"
          className="mx-auto max-w-6xl px-4 pb-16 pt-4 md:px-6"
        >
          <h2 className="text-h2 text-slate-900">Tính năng</h2>

          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-4 md:gap-6">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <Card key={feature.title} className="flex flex-col gap-2 p-6">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-h3 text-slate-900">{feature.title}</h3>
                    <span
                      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary-50 text-primary-600"
                      aria-hidden="true"
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="text-body text-slate-600">{feature.description}</p>
                </Card>
              );
            })}
          </div>
        </section>

        <section className="bg-primary-600 px-4 py-12 text-white md:px-6">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 text-center md:flex-row md:text-left">
            <h2 className="text-h2 text-white">Sẵn sàng tạo video đầu tiên?</h2>
            <LinkButton
              href="/register"
              variant="secondary"
              size="md"
              className="bg-white text-slate-900 hover:bg-slate-100"
            >
              Bắt đầu ngay
            </LinkButton>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white px-4 py-8 md:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 md:flex-row">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 text-h3 text-slate-900 md:min-h-8"
          >
            <span
              className="flex h-8 w-8 items-center justify-center rounded-md bg-primary-50 text-primary-600"
              aria-hidden="true"
            >
              <Megaphone className="h-4 w-4" />
            </span>
            <span>AdStudio VN</span>
          </Link>

          <div className="flex flex-wrap items-center justify-center gap-6 text-body text-slate-600">
            <Link href="/terms" className="hover:text-slate-900">
              Điều khoản sử dụng
            </Link>
            <Link href="/privacy" className="hover:text-slate-900">
              Chính sách bảo mật
            </Link>
          </div>

          <p className="text-caption text-slate-500">© 2026 AdStudio VN</p>
        </div>
      </footer>
    </div>
  );
}
