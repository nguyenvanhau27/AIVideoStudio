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
import { MOCK_PRODUCTS, MOCK_SESSION } from "@/lib/mock";
import type { ProductItem, ProjectItem } from "@/lib/types";

export type DashboardInitialState = "default" | "loading" | "error" | "empty";

type VisualTone = "navy" | "cream" | "sage" | "amber";

interface DashboardVideoCard {
  id: string;
  projectId: string;
  title: string;
  dateLabel: string;
  status: "approved" | "review" | "rendering";
  progress?: number;
  tone: VisualTone;
}

const SAMPLE_RECENT_VIDEOS: DashboardVideoCard[] = [
  {
    id: "vid-1",
    projectId: "proj-01",
    title: "Áo thun cotton nam",
    dateLabel: "24/09/2025",
    status: "approved",
    tone: "navy",
  },
  {
    id: "vid-2",
    projectId: "proj-03",
    title: "Túi tote vải canvas",
    dateLabel: "23/09/2025",
    status: "review",
    tone: "cream",
  },
  {
    id: "vid-3",
    projectId: "proj-02",
    title: "Bình giữ nhiệt 500ml",
    dateLabel: "22/09/2025",
    status: "approved",
    tone: "sage",
  },
  {
    id: "vid-4",
    projectId: "proj-04",
    title: "Nến thơm gỗ tuyết tùng",
    dateLabel: "21/09/2025",
    status: "approved",
    tone: "amber",
  },
];

const SAMPLE_DASHBOARD_PRODUCTS = [
  {
    id: MOCK_PRODUCTS[0]?.id ?? "prod-01",
    name: "Áo thun cotton nam",
    priceVnd: 189000,
    tone: "navy" as VisualTone,
  },
  {
    id: MOCK_PRODUCTS[1]?.id ?? "prod-02",
    name: "Túi tote vải canvas",
    priceVnd: 129000,
    tone: "cream" as VisualTone,
  },
  {
    id: MOCK_PRODUCTS[2]?.id ?? "prod-03",
    name: "Bình giữ nhiệt 500ml",
    priceVnd: 249000,
    tone: "sage" as VisualTone,
  },
];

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

const ONBOARDING_STEPS = [
  { step: 1, label: "Thêm sản phẩm" },
  { step: 2, label: "Tải ảnh" },
  { step: 3, label: "Tạo video đầu tiên" },
];

export function DashboardView({
  initialState = "default",
}: {
  initialState?: DashboardInitialState;
}) {
  const toasts = useAppToasts();
  const [viewState, setViewState] =
    useState<DashboardInitialState>(initialState);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);

  useEffect(() => {
    setViewState(initialState);
  }, [initialState]);

  const loadData = useCallback(async () => {
    setViewState("loading");
    try {
      const [loadedProducts, loadedProjects] = await Promise.all([
        dataClient.listProducts(),
        dataClient.listProjects(),
      ]);
      setProducts(loadedProducts);
      setProjects(loadedProjects);
      setViewState(loadedProducts.length === 0 ? "empty" : "default");
    } catch {
      setViewState("error");
      toasts.networkError(() => {
        void loadData();
      });
    }
  }, [toasts]);

  useEffect(() => {
    if (initialState === "default") {
      void dataClient.listProducts().then(setProducts);
      void dataClient.listProjects().then(setProjects);
    }
  }, [initialState]);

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

        <div className="flex flex-col gap-3">
          <Skeleton className="h-6 w-36" />
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <Card key={n} className="flex flex-col gap-3 p-3">
                <Skeleton className="h-28 w-full rounded-md" />
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-4 w-20" />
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
              void loadData();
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
              href="/products"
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

  const firstName = MOCK_SESSION.displayName.split(" ").at(-1) ?? "Lan";
  const renderingCount =
    projects.filter((p) => p.status === "rendering").length || 1;

  const displayedProducts =
    products.length > 0
      ? products.slice(0, 3).map((item, idx) => ({
          id: item.id,
          name: item.name,
          priceVnd: item.priceVnd,
          tone: TONE_ORDER[idx % TONE_ORDER.length] ?? "navy",
        }))
      : SAMPLE_DASHBOARD_PRODUCTS;

  return (
    <div className="flex flex-col gap-6 md:gap-8">
      {/* Greeting & Primary CTA */}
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

      {/* Active Render Banner */}
      <div
        role="status"
        className="flex flex-col gap-3 rounded-lg border border-primary-600/30 bg-primary-50/60 px-4 py-3 md:flex-row md:items-center md:justify-between"
      >
        <div className="flex items-start gap-2.5 text-body text-primary-600 md:items-center">
          <Info className="mt-0.5 h-4 w-4 shrink-0 md:mt-0" aria-hidden="true" />
          <span>{renderingCount} video đang được dựng. Bạn có thể rời trang.</span>
        </div>

        <Link
          href="/studio"
          className="inline-flex items-center gap-1 self-start pl-6 text-label text-primary-600 hover:text-primary-700 md:self-auto md:pl-0"
        >
          <span>Xem tiến trình</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {/* 4 Metric Cards */}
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
          <span className="text-h1 text-slate-900">2</span>
        </Card>

        <Card className="flex flex-col gap-2 p-4">
          <span className="text-caption text-slate-500">Đã duyệt</span>
          <span className="text-h1 text-slate-900">8</span>
        </Card>

        <Card className="flex flex-col justify-between gap-2 p-4">
          <div className="flex flex-col gap-2">
            <span className="text-caption text-slate-500">Lượt AI còn lại</span>
            <span className="text-h1 text-slate-900">3</span>
          </div>
          <Progress value={30} />
        </Card>
      </section>

      {/* Cần xử lý */}
      <section className="flex flex-col gap-4">
        <h2 className="text-h2 text-slate-900">Cần xử lý</h2>

        <div className="grid grid-cols-2 gap-4">
          <Card className="flex flex-col gap-3 p-3 md:flex-row md:items-center md:gap-5 md:p-4">
            <ProductThumb
              tone="navy"
              className="aspect-[3/4] w-full md:h-40 md:w-28 md:shrink-0"
            />
            <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
              <StatusBadge status="review" />
              <h3 className="text-label text-slate-900">Áo thun cotton nam</h3>
              <LinkButton
                href="/review"
                variant="secondary"
                size="sm"
                className="mt-1 w-full md:w-auto"
              >
                Duyệt ngay
              </LinkButton>
            </div>
          </Card>

          <Card className="flex flex-col gap-3 p-3 md:flex-row md:items-center md:gap-5 md:p-4">
            <ProductThumb
              tone="cream"
              className="aspect-[3/4] w-full md:h-40 md:w-28 md:shrink-0"
            />
            <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
              <StatusBadge status="rendering" />
              <h3 className="text-label text-slate-900">Túi tote vải canvas</h3>
              <div className="mt-1 flex w-full flex-col gap-1.5">
                <div className="flex items-center justify-between text-caption">
                  <span className="text-slate-500">Tiến độ</span>
                  <span className="text-label text-primary-600">45%</span>
                </div>
                <Progress value={45} />
              </div>
            </div>
          </Card>
        </div>
      </section>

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

        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {SAMPLE_RECENT_VIDEOS.map((video) => (
            <Link key={video.id} href="/review" className="block">
              <Card interactive className="flex h-full flex-col gap-3 p-3">
                <ProductThumb tone={video.tone} className="h-28 w-full" />
                <div className="flex flex-col items-start gap-1">
                  <h3 className="text-label text-slate-900">{video.title}</h3>
                  <span className="text-caption text-slate-500">
                    {video.dateLabel}
                  </span>
                  <div className="pt-1">
                    <StatusBadge status={video.status} />
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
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
          {displayedProducts.map((product) => (
            <Link
              key={product.id}
              href={`/products/${product.id}`}
              className="block"
            >
              <Card interactive className="flex h-full flex-col gap-3 p-3">
                <ProductThumb tone={product.tone} className="h-28 w-full" />
                <div className="flex flex-col gap-1">
                  <h3 className="text-label text-slate-900">{product.name}</h3>
                  <span className="text-caption text-slate-500">
                    {formatVnd(product.priceVnd)}
                  </span>
                </div>
              </Card>
            </Link>
          ))}

          <Link
            href="/products"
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
