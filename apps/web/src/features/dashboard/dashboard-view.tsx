"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ChevronRight,
  Flame,
  Info,
  Plus,
  ShoppingBag,
  Sparkles,
  Thermometer,
} from "lucide-react";
import {
  Alert,
  Button,
  Card,
  LinkButton,
  Progress,
  Skeleton,
  StatusBadge,
} from "@/components/ui";
import { useAppToasts } from "@/lib/app-toasts";
import { dataClient } from "@/lib/data-client";
import { formatVnd } from "@/lib/format";
import type { ProductItem, ProjectItem, UserSession } from "@/lib/types";

export type DashboardInitialState = "default" | "loading" | "error" | "empty";

type VisualTone = "navy" | "cream" | "sage" | "amber";

const TONE_ORDER: VisualTone[] = ["navy", "cream", "sage", "amber"];

const TONE_STYLES: Record<
  VisualTone,
  { bg: string; fg: string; icon: typeof ShoppingBag }
> = {
  navy: { bg: "bg-info-bg", fg: "text-primary-800", icon: ShoppingBag },
  cream: { bg: "bg-warning-bg", fg: "text-warning-text", icon: ShoppingBag },
  sage: { bg: "bg-success-bg", fg: "text-success", icon: Thermometer },
  amber: { bg: "bg-danger-bg", fg: "text-warning-text", icon: Flame },
};

const ONBOARDING_STEPS = [
  { step: 1, label: "Thêm sản phẩm" },
  { step: 2, label: "Tải ảnh" },
  { step: 3, label: "Tạo video đầu tiên" },
];

function ProductThumb({
  tone,
  className = "h-28 w-full",
}: {
  tone: VisualTone;
  className?: string;
}) {
  const style = TONE_STYLES[tone];
  const Icon = style.icon;
  return (
    <div
      className={`flex items-center justify-center rounded-md ${style.bg} ${className}`}
      aria-hidden="true"
    >
      <Icon className={`h-10 w-10 ${style.fg}`} strokeWidth={1.5} />
    </div>
  );
}

function formatDateVi(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "28/12/2026";
  return date.toLocaleDateString("vi-VN");
}

function mapBadgeStatus(
  status: ProjectItem["status"],
): "draft" | "rendering" | "review" | "approved" | "failed" {
  if (status === "awaiting_review") return "review";
  if (status === "awaiting_script" || status === "draft") return "draft";
  return status;
}

export function DashboardView({
  initialState = "default",
}: {
  initialState?: DashboardInitialState;
}) {
  const toasts = useAppToasts();
  const [viewState, setViewState] = useState<DashboardInitialState>(() =>
    initialState === "default" ? "loading" : initialState,
  );
  const [session, setSession] = useState<UserSession | null>(null);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);

  const loadDashboardData = useCallback(async () => {
    if (initialState === "loading") {
      setViewState("loading");
      return;
    }

    setViewState("loading");
    try {
      const [loadedSession, loadedProducts, loadedProjects] =
        await Promise.all([
          dataClient.getSession(),
          dataClient.listProducts(),
          dataClient.listProjects(),
        ]);

      setSession(loadedSession);
      setProducts(loadedProducts);
      setProjects(loadedProjects);

      if (initialState === "empty" || loadedProducts.length === 0) {
        setViewState("empty");
      } else {
        setViewState("default");
      }
    } catch {
      setViewState("error");
      toasts.networkError(() => {
        void loadDashboardData();
      });
    }
  }, [initialState, toasts]);

  useEffect(() => {
    if (initialState === "error") {
      setViewState("error");
      return;
    }
    if (initialState === "empty") {
      setViewState("empty");
      return;
    }
    void loadDashboardData();
  }, [initialState, loadDashboardData]);

  if (viewState === "loading") {
    return (
      <div
        className="flex flex-col gap-6"
        aria-busy="true"
        aria-label="Đang tải tổng quan"
      >
        <div className="flex flex-col gap-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-5 w-72" />
        </div>

        <Skeleton className="h-12 w-full rounded-lg" />

        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <Card key={n} className="flex flex-col gap-3 p-4">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-8 w-12" />
            </Card>
          ))}
        </div>

        <div className="flex flex-col gap-3">
          <Skeleton className="h-6 w-28" />
          <div className="grid grid-cols-2 gap-4">
            {[1, 2].map((n) => (
              <Card key={n} className="flex flex-col gap-4 p-4">
                <Skeleton className="h-36 w-full rounded-md" />
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-9 w-full" />
              </Card>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <Skeleton className="h-6 w-32" />
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <Card key={n} className="flex flex-col gap-3 p-3">
                <Skeleton className="h-28 w-full rounded-md" />
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-4 w-16" />
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (viewState === "error") {
    return (
      <div className="mx-auto mt-6 w-full max-w-md md:mt-12">
        <Card className="flex flex-col gap-4 p-6">
          <Alert tone="danger" title="Không tải được dữ liệu" />

          <Button
            variant="outline"
            size="md"
            fullWidth
            onClick={() => {
              void loadDashboardData();
            }}
          >
            Thử lại
          </Button>
        </Card>
      </div>
    );
  }

  if (viewState === "empty") {
    return (
      <div className="mx-auto mt-6 w-full max-w-md md:mt-12">
        <Card className="flex flex-col items-center p-6 text-center md:p-8">
          <span
            className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-50 text-primary-600"
            aria-hidden="true"
          >
            <Sparkles className="h-6 w-6" />
          </span>

          <h2 className="mt-4 text-h2 text-slate-900">
            Chào mừng đến AdStudio VN
          </h2>
          <p className="mt-1 text-body text-slate-600">
            Tạo video quảng cáo đầu tiên trong ba bước.
          </p>

          <ol className="mt-6 flex w-full flex-col gap-3 text-left">
            {ONBOARDING_STEPS.map((item) => (
              <li
                key={item.step}
                className="flex items-center gap-3 rounded-lg bg-slate-50 px-4 py-3"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-caption text-slate-600 shadow-sm">
                  {item.step}
                </span>
                <span className="text-label text-slate-900">{item.label}</span>
              </li>
            ))}
          </ol>

          <div className="mt-6 w-full md:w-auto">
            <LinkButton
              href="/products/new"
              variant="primary"
              size="md"
              fullWidth
              icon={<Plus className="h-4 w-4" />}
            >
              Thêm sản phẩm
            </LinkButton>
          </div>
        </Card>
      </div>
    );
  }

  const firstName =
    session?.displayName.trim().split(/\s+/).at(-1) ?? "Lan";

  const renderingProjects = projects.filter((p) => p.status === "rendering");
  const awaitingReviewProjects = projects.filter(
    (p) => p.status === "awaiting_review",
  );
  const approvedProjects = projects.filter((p) => p.status === "approved");

  const renderingCount = renderingProjects.length;
  const awaitingReviewCount = awaitingReviewProjects.length;
  const approvedCount = approvedProjects.length;
  const remainingCredits = 3;

  const actionRequiredProjects = projects
    .filter(
      (p) =>
        p.status === "awaiting_review" ||
        p.status === "rendering" ||
        p.status === "failed",
    )
    .slice(0, 2);

  const recentVideos = projects
    .filter(
      (p) =>
        p.status === "approved" ||
        p.status === "awaiting_review" ||
        p.status === "rendering",
    )
    .slice(0, 4);

  const displayedProducts = products.slice(0, 3);
  const firstRenderingProject = renderingProjects[0];

  return (
    <div className="flex flex-col gap-6 md:gap-8">
      {/* Lời chào & Nút hành động chính */}
      <section className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-h1 text-slate-900">Xin chào, {firstName}</h2>
          <p className="mt-1 text-body text-slate-600">
            Hôm nay bạn muốn quảng cáo sản phẩm nào?
          </p>
        </div>

        <LinkButton
          href="/studio"
          variant="primary"
          size="md"
          icon={<Plus className="h-4 w-4" />}
          className="w-full md:w-auto"
        >
          Tạo video mới
        </LinkButton>
      </section>

      {/* Banner thông báo khi có video đang dựng */}
      {renderingCount > 0 ? (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-lg border border-primary-600/30 bg-primary-50/60 px-4 py-3 md:flex-row md:items-center md:justify-between"
        >
          <div className="flex items-start gap-2.5 text-body text-primary-600 md:items-center">
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 md:mt-0"
              aria-hidden="true"
            />
            <span>
              {renderingCount} video đang được dựng. Bạn có thể rời trang.
            </span>
          </div>

          <Link
            href={
              firstRenderingProject
                ? `/studio/${firstRenderingProject.id}?state=rendering`
                : "/studio"
            }
            className="inline-flex items-center gap-1 self-start pl-6 text-label text-primary-600 hover:text-primary-700 md:self-auto md:pl-0"
          >
            <span>Xem tiến trình</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      ) : null}

      {/* 4 Thẻ số liệu */}
      <section
        aria-label="Thống kê nhanh"
        className="grid grid-cols-2 gap-4 md:grid-cols-4"
      >
        <Card className="flex flex-col gap-2 p-4">
          <span className="text-caption text-slate-500">Đang dựng</span>
          <span className="text-h1 text-slate-900">{renderingCount}</span>
        </Card>

        <Card className="flex flex-col gap-2 p-4">
          <span className="text-caption text-slate-500">Chờ duyệt</span>
          <span className="text-h1 text-slate-900">{awaitingReviewCount}</span>
        </Card>

        <Card className="flex flex-col gap-2 p-4">
          <span className="text-caption text-slate-500">Đã duyệt</span>
          <span className="text-h1 text-slate-900">{approvedCount}</span>
        </Card>

        <Card className="flex flex-col justify-between gap-2 p-4">
          <div className="flex flex-col gap-2">
            <span className="text-caption text-slate-500">Lượt AI còn lại</span>
            <span className="text-h1 text-slate-900">{remainingCredits}</span>
          </div>
          <Progress value={Math.round((remainingCredits / 3) * 100)} />
        </Card>
      </section>

      {/* Cần xử lý */}
      {actionRequiredProjects.length > 0 ? (
        <section className="flex flex-col gap-4">
          <h2 className="text-h2 text-slate-900">Cần xử lý</h2>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {actionRequiredProjects.map((project, idx) => {
              const tone = TONE_ORDER[idx % TONE_ORDER.length] ?? "navy";
              const progress = project.job?.progress ?? 45;

              return (
                <Card
                  key={project.id}
                  className="flex flex-col gap-3 p-3 md:flex-row md:items-center md:gap-5 md:p-4"
                >
                  <ProductThumb
                    tone={tone}
                    className="aspect-[3/4] w-full md:h-40 md:w-28 md:shrink-0"
                  />
                  <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
                    <StatusBadge status={mapBadgeStatus(project.status)} />
                    <h3 className="text-label text-slate-900">
                      {project.productName}
                    </h3>

                    {project.status === "awaiting_review" ? (
                      <LinkButton
                        href={`/review/${project.id}`}
                        variant="secondary"
                        size="sm"
                        className="mt-1 w-full md:w-auto"
                      >
                        Duyệt ngay
                      </LinkButton>
                    ) : project.status === "rendering" ? (
                      <div className="mt-1 flex w-full flex-col gap-1.5">
                        <div className="flex items-center justify-between text-caption">
                          <span className="text-slate-500">Tiến độ</span>
                          <span className="text-label text-primary-600">
                            {progress}%
                          </span>
                        </div>
                        <Progress value={progress} />
                      </div>
                    ) : (
                      <LinkButton
                        href={`/studio/${project.id}?state=edit`}
                        variant="outline"
                        size="sm"
                        className="mt-1 w-full md:w-auto"
                      >
                        Dựng lại
                      </LinkButton>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Video gần đây */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-h2 text-slate-900">Video gần đây</h2>
          <Link
            href="/review"
            className="text-label text-primary-600 hover:text-primary-700"
          >
            Xem tất cả
          </Link>
        </div>

        {recentVideos.length === 0 ? (
          <Card className="p-6 text-center">
            <p className="text-body text-slate-600">
              Chưa có video nào được tạo. Bấm &ldquo;Tạo video mới&rdquo; để
              bắt đầu.
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {recentVideos.map((video, idx) => {
              const tone = TONE_ORDER[idx % TONE_ORDER.length] ?? "navy";
              const targetHref =
                video.status === "rendering"
                  ? `/studio/${video.id}?state=rendering`
                  : `/review/${video.id}`;

              return (
                <Link key={video.id} href={targetHref} className="block">
                  <Card interactive className="flex h-full flex-col gap-3 p-3">
                    <ProductThumb tone={tone} className="h-28 w-full" />
                    <div className="flex flex-col items-start gap-1">
                      <h3 className="text-label text-slate-900">
                        {video.productName}
                      </h3>
                      <span className="text-caption text-slate-500">
                        {formatDateVi(video.updatedAt)}
                      </span>
                      <div className="pt-1">
                        <StatusBadge status={mapBadgeStatus(video.status)} />
                      </div>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Sản phẩm của bạn */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-h2 text-slate-900">Sản phẩm của bạn</h2>
          <Link
            href="/products"
            className="text-label text-primary-600 hover:text-primary-700"
          >
            Xem tất cả
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {displayedProducts.map((product, idx) => {
            const tone = TONE_ORDER[idx % TONE_ORDER.length] ?? "navy";
            return (
              <Link
                key={product.id}
                href={`/products/${product.id}`}
                className="block"
              >
                <Card interactive className="flex h-full flex-col gap-3 p-3">
                  <ProductThumb tone={tone} className="h-28 w-full" />
                  <div className="flex flex-col gap-1">
                    <h3 className="text-label text-slate-900">
                      {product.name}
                    </h3>
                    <span className="text-caption text-slate-500">
                      {formatVnd(product.priceVnd)}
                    </span>
                  </div>
                </Card>
              </Link>
            );
          })}

          <Link
            href="/products/new"
            className="flex min-h-44 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-white p-4 text-center text-slate-600 transition-colors hover:border-primary-600 hover:bg-primary-50/40 hover:text-primary-600"
          >
            <Plus className="h-5 w-5" aria-hidden="true" />
            <span className="text-label">+ Thêm sản phẩm</span>
          </Link>
        </div>
      </section>
    </div>
  );
}