"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Flame,
  Image as ImageIcon,
  Megaphone,
  MessageSquareText,
  Package,
  Plus,
  ShoppingBag,
  Sparkles,
  Thermometer,
  Volume2,
} from "lucide-react";
import {
  Alert,
  Badge,
  Breadcrumb,
  Button,
  Card,
  EmptyState,
  LinkButton,
  Modal,
  Skeleton,
  StatusBadge,
  Stepper,
} from "@/components/ui";
import { useAppToasts } from "@/lib/app-toasts";
import { cn } from "@/lib/cn";
import { dataClient } from "@/lib/data-client";
import { formatVnd } from "@/lib/format";
import type { AssetItem, ProductItem, ProjectItem } from "@/lib/types";

export type StudioInitialState =
  | "default"
  | "step2"
  | "step3"
  | "loading"
  | "empty"
  | "error"
  | "d11"
  | "d12";

type VisualTone = "navy" | "cream" | "sage" | "amber" | "slate";

type VideoGoal = "review" | "promo" | "intro";
type VoiceStyle = "female_north" | "female_south" | "male_north" | "none";

const STEP_LABELS = [
  "1. Chọn sản phẩm",
  "2. Ảnh & thông tin",
  "3. Kịch bản & giọng",
];

const VIDEO_GOALS: Array<{
  id: VideoGoal;
  title: string;
  description: string;
  icon: typeof MessageSquareText;
}> = [
  {
    id: "review",
    title: "Đánh giá trải nghiệm thực tế",
    description: "Kể trải nghiệm sử dụng gần gũi, dễ tạo thiện cảm trên TikTok.",
    icon: MessageSquareText,
  },
  {
    id: "promo",
    title: "Giới thiệu ưu đãi & chốt đơn",
    description: "Nhấn mạnh mức giá, quà tặng và kêu gọi đặt hàng ngay.",
    icon: Megaphone,
  },
  {
    id: "intro",
    title: "Nêu bật tính năng sản phẩm",
    description: "Đi thẳng vào chất liệu, công dụng và điểm khác biệt chính.",
    icon: Sparkles,
  },
];

const VOICE_OPTIONS: Array<{
  id: VoiceStyle;
  title: string;
  subtitle: string;
}> = [
  {
    id: "female_north",
    title: "Nữ miền Bắc · Tự nhiên",
    subtitle: "Giọng đọc rõ ràng, tốc độ vừa phải, phù hợp đa số sản phẩm",
  },
  {
    id: "female_south",
    title: "Nữ miền Nam · Thân thiện",
    subtitle: "Giọng đọc ấm áp, gần gũi cho thời trang và đời sống",
  },
  {
    id: "male_north",
    title: "Nam miền Bắc · Chắc chắn",
    subtitle: "Phù hợp đồ gia dụng, phụ kiện công nghệ và thể thao",
  },
  {
    id: "none",
    title: "Không dùng giọng đọc",
    subtitle: "Chỉ hiển thị chữ phụ đề trên màn hình cùng nhạc nền",
  },
];

const TONE_ORDER: VisualTone[] = ["navy", "cream", "sage", "amber", "slate"];

const TONE_STYLES: Record<
  VisualTone,
  { bg: string; fg: string; icon: typeof ShoppingBag }
> = {
  navy: { bg: "bg-info-bg", fg: "text-primary-800", icon: ShoppingBag },
  cream: { bg: "bg-warning-bg", fg: "text-warning-text", icon: ShoppingBag },
  sage: { bg: "bg-success-bg", fg: "text-success", icon: Thermometer },
  amber: { bg: "bg-danger-bg", fg: "text-warning-text", icon: Flame },
  slate: { bg: "bg-slate-100", fg: "text-slate-600", icon: ImageIcon },
};

function ProductThumb({
  tone,
  className = "h-16 w-16",
}: {
  tone: VisualTone;
  className?: string;
}) {
  const style = TONE_STYLES[tone];
  const Icon = style.icon;
  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-md ${style.bg} ${className}`}
      aria-hidden="true"
    >
      <Icon className={`h-7 w-7 ${style.fg}`} strokeWidth={1.5} />
    </div>
  );
}

function mapProjectBadgeStatus(
  status: ProjectItem["status"],
): "draft" | "rendering" | "review" | "approved" | "failed" {
  if (status === "awaiting_review") return "review";
  if (status === "awaiting_script" || status === "draft") return "draft";
  return status;
}

export function StudioView({
  initialState = "default",
  initialProductId,
  initialCredits = 3,
}: {
  initialState?: StudioInitialState;
  initialProductId?: string;
  initialCredits?: number;
}) {
  const router = useRouter();
  const toasts = useAppToasts();

  const [viewState, setViewState] = useState<
    "default" | "loading" | "empty" | "error"
  >(() => {
    if (initialState === "error") return "error";
    if (initialState === "empty") return "empty";
    return "loading";
  });

  const [step, setStep] = useState<number>(() => {
    if (initialState === "step2") return 1;
    if (
      initialState === "step3" ||
      initialState === "d11" ||
      initialState === "d12"
    ) {
      return 2;
    }
    return initialProductId ? 1 : 0;
  });

  const [products, setProducts] = useState<ProductItem[]>([]);
  const [allAssets, setAllAssets] = useState<AssetItem[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<string>(
    initialProductId ?? "",
  );

  const [assets, setAssets] = useState<AssetItem[]>([]);
  const [selectedAssetIds, setSelectedAssetIds] = useState<string[]>([]);
  const [goal, setGoal] = useState<VideoGoal>("review");
  const [voice, setVoice] = useState<VoiceStyle>("female_north");
  const [submitting, setSubmitting] = useState(false);

  const [remainingCredits] = useState<number>(
    initialState === "d11" ? 0 : initialCredits,
  );
  const [outOfCreditsOpen, setOutOfCreditsOpen] = useState(
    initialState === "d11",
  );
  const [notReadyOpen, setNotReadyOpen] = useState(initialState === "d12");

  const loadInitialData = useCallback(async () => {
    if (initialState === "loading") {
      setViewState("loading");
      return;
    }

    setViewState("loading");
    try {
      const [loadedProducts, loadedAssets, loadedProjects] = await Promise.all([
        dataClient.listProducts(),
        dataClient.listAllAssets(),
        dataClient.listProjects(),
      ]);

      setProducts(loadedProducts);
      setAllAssets(loadedAssets);
      setProjects(loadedProjects);

      if (initialState === "empty" || loadedProducts.length === 0) {
        setViewState("empty");
        return;
      }

      const targetId =
        initialProductId &&
        loadedProducts.some((p) => p.id === initialProductId)
          ? initialProductId
          : (loadedProducts[0]?.id ?? "");

      setSelectedProductId(targetId);
      setViewState("default");
    } catch {
      setViewState("error");
      toasts.networkError(() => {
        void loadInitialData();
      });
    }
  }, [initialState, initialProductId, toasts]);

  useEffect(() => {
    if (initialState === "error") {
      setViewState("error");
      return;
    }
    if (initialState === "empty") {
      setViewState("empty");
      return;
    }
    void loadInitialData();
  }, [initialState, loadInitialData]);

  // Nạp lại danh sách ảnh của sản phẩm mỗi khi đổi selectedProductId
  useEffect(() => {
    if (!selectedProductId) return;
    let active = true;

    void dataClient.listAssets(selectedProductId).then((loadedAssets) => {
      if (!active) return;
      setAssets(loadedAssets);
      setSelectedAssetIds(loadedAssets.map((item) => item.id));
    });

    return () => {
      active = false;
    };
  }, [selectedProductId]);

  const selectedProduct =
    products.find((item) => item.id === selectedProductId) ?? products[0];

  const resumeProjects = projects.filter(
    (item) =>
      item.status === "awaiting_script" ||
      item.status === "draft" ||
      item.status === "rendering" ||
      item.status === "awaiting_review",
  );

  function toggleAssetSelection(assetId: string) {
    setSelectedAssetIds((prev) =>
      prev.includes(assetId)
        ? prev.filter((id) => id !== assetId)
        : [...prev, assetId],
    );
  }

  function handleNextFromStep1() {
    if (!selectedProduct) return;
    setStep(1);
  }

  function handleNextFromStep2() {
    if (selectedAssetIds.length === 0) {
      setNotReadyOpen(true);
      return;
    }
    setStep(2);
  }

  async function handleGenerateScripts() {
    if (!selectedProduct || submitting) return;

    if (selectedAssetIds.length === 0) {
      setNotReadyOpen(true);
      return;
    }

    if (remainingCredits <= 0) {
      setOutOfCreditsOpen(true);
      return;
    }

    setSubmitting(true);
    try {
      const project = await dataClient.createProject(selectedProduct.id);
      toasts.scriptReady();
      router.push(`/studio/${project.id}?goal=${goal}&voice=${voice}`);
    } catch {
      toasts.networkError(() => {
        void handleGenerateScripts();
      });
    } finally {
      setSubmitting(false);
    }
  }

  if (viewState === "loading") {
    return (
      <div
        className="mx-auto flex w-full max-w-4xl flex-col gap-6"
        aria-busy="true"
      >
        <div className="flex flex-col gap-2">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-8 w-64" />
        </div>
        <Skeleton className="h-10 w-full rounded-lg" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <Card key={n} className="flex items-center gap-4 p-4">
              <Skeleton className="h-16 w-16 rounded-md" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-4 w-24" />
              </div>
            </Card>
          ))}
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
              void loadInitialData();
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
        <EmptyState
          icon={<Package className="h-6 w-6" />}
          title="Chưa có sản phẩm để tạo video"
          text="Hãy thêm ít nhất 1 sản phẩm kèm ảnh trước khi bắt đầu tạo kịch bản quảng cáo."
          action={
            <LinkButton
              href="/products/new"
              variant="primary"
              size="md"
              icon={<Plus className="h-4 w-4" />}
            >
              Thêm sản phẩm
            </LinkButton>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Breadcrumb
          items={[
            { label: "Tổng quan", href: "/dashboard" },
            { label: "Tạo video mới" },
          ]}
        />
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-h1 text-slate-900">Tạo video quảng cáo</h2>
            <p className="mt-1 text-body text-slate-600">
              Chọn sản phẩm và ảnh để AI viết 3 phương án kịch bản tiếng Việt.
            </p>
          </div>
          <Badge tone="info">Còn {remainingCredits} lượt AI hôm nay</Badge>
        </div>

        <div className="pt-2">
          <Stepper steps={STEP_LABELS} current={step} />
        </div>
      </div>

      {/* BƯỚC 1: CHỌN SẢN PHẨM & MỞ LẠI DỰ ÁN ĐANG LÀM */}
      {step === 0 ? (
        <div className="flex flex-col gap-6">
          <Card className="flex flex-col gap-4 p-4 md:p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-h3 text-slate-900">
                  Chọn sản phẩm muốn quảng cáo
                </h3>
                <p className="mt-0.5 text-body text-slate-600">
                  Mỗi video được tạo từ thông tin và ảnh của một sản phẩm.
                </p>
              </div>
              <LinkButton
                href="/products/new"
                variant="outline"
                size="sm"
                icon={<Plus className="h-4 w-4" />}
              >
                Thêm sản phẩm
              </LinkButton>
            </div>

            <div
              role="radiogroup"
              aria-label="Danh sách sản phẩm"
              className="grid grid-cols-1 gap-3 md:grid-cols-2"
            >
              {products.map((product, idx) => {
                const selected = product.id === selectedProductId;
                const count = allAssets.filter(
                  (a) => a.productId === product.id,
                ).length;
                const tone = TONE_ORDER[idx % TONE_ORDER.length] ?? "navy";

                return (
                  <button
                    key={product.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setSelectedProductId(product.id)}
                    className={cn(
                      "flex items-center gap-3 rounded-lg border p-3.5 text-left transition-colors cursor-pointer",
                      selected
                        ? "border-primary-600 bg-primary-50/50 ring-1 ring-primary-600"
                        : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50",
                    )}
                  >
                    <ProductThumb tone={tone} />

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-label text-slate-900">
                        {product.name}
                      </p>
                      <p className="mt-0.5 text-caption text-slate-500">
                        {formatVnd(product.priceVnd)} · {count} ảnh
                      </p>
                      {product.offer ? (
                        <p className="mt-1 truncate text-caption text-primary-600">
                          {product.offer}
                        </p>
                      ) : null}
                    </div>

                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                        selected
                          ? "border-primary-600 bg-primary-600 text-white"
                          : "border-slate-300 bg-white",
                      )}
                    >
                      {selected ? <Check className="h-3.5 w-3.5" /> : null}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-4 md:flex-row md:justify-end">
              <LinkButton
                href="/dashboard"
                variant="ghost"
                size="md"
                className="w-full md:w-auto"
              >
                Hủy
              </LinkButton>
              <Button
                type="button"
                variant="primary"
                size="md"
                disabled={!selectedProduct}
                icon={<ArrowRight className="h-4 w-4" />}
                onClick={handleNextFromStep1}
                className="w-full md:w-auto"
              >
                Tiếp tục
              </Button>
            </div>
          </Card>

          {resumeProjects.length > 0 ? (
            <section className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="text-h3 text-slate-900">
                  Mở lại dự án đang làm
                </h3>
                <span className="text-caption text-slate-500">
                  {resumeProjects.length} dự án
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {resumeProjects.map((project, idx) => {
                  const targetHref =
                    project.status === "awaiting_review" ||
                    project.status === "approved"
                      ? `/review/${project.id}`
                      : `/studio/${project.id}`;
                  const tone = TONE_ORDER[idx % TONE_ORDER.length] ?? "navy";

                  return (
                    <Link key={project.id} href={targetHref} className="block">
                      <Card
                        interactive
                        className="flex items-center justify-between gap-3 p-4"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <ProductThumb tone={tone} className="h-12 w-12" />
                          <div className="min-w-0">
                            <p className="truncate text-label text-slate-900">
                              {project.productName}
                            </p>
                            <div className="mt-1 flex items-center gap-2 text-caption text-slate-500">
                              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>
                                Lần dựng #{Math.max(1, project.renderCount)}
                              </span>
                            </div>
                          </div>
                        </div>

                        <StatusBadge
                          status={mapProjectBadgeStatus(project.status)}
                        />
                      </Card>
                    </Link>
                  );
                })}
              </div>
            </section>
          ) : null}
        </div>
      ) : null}

      {/* BƯỚC 2: CHỌN ẢNH & XÁC NHẬN THÔNG TIN SẢN PHẨM */}
      {step === 1 && selectedProduct ? (
        <Card className="flex flex-col gap-6 p-4 md:p-6">
          <div className="flex flex-col gap-1 border-b border-slate-200 pb-4 md:flex-row md:items-center md:justify-between">
            <div>
              <span className="text-caption text-slate-500">
                Sản phẩm đã chọn
              </span>
              <h3 className="text-h3 text-slate-900">{selectedProduct.name}</h3>
            </div>
            <LinkButton
              href={`/products/${selectedProduct.id}`}
              variant="outline"
              size="sm"
            >
              Sửa thông tin & ảnh
            </LinkButton>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-label text-slate-900">
                Chọn ảnh đưa vào video ({selectedAssetIds.length}/
                {assets.length})
              </span>
              {assets.length > 0 ? (
                <button
                  type="button"
                  onClick={() =>
                    setSelectedAssetIds(
                      selectedAssetIds.length === assets.length
                        ? []
                        : assets.map((a) => a.id),
                    )
                  }
                  className="text-label text-primary-600 hover:text-primary-700 cursor-pointer"
                >
                  {selectedAssetIds.length === assets.length
                    ? "Bỏ chọn tất cả"
                    : "Chọn tất cả"}
                </button>
              ) : null}
            </div>

            {assets.length === 0 ? (
              <Alert
                tone="warning"
                title="Sản phẩm này chưa có ảnh"
                action={
                  <LinkButton
                    href={`/products/${selectedProduct.id}`}
                    variant="secondary"
                    size="sm"
                  >
                    Tải ảnh lên
                  </LinkButton>
                }
              />
            ) : (
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {assets.map((asset, idx) => {
                  const checked = selectedAssetIds.includes(asset.id);
                  const tone = TONE_ORDER[idx % TONE_ORDER.length] ?? "navy";
                  const style = TONE_STYLES[tone];
                  const Icon = style.icon;

                  return (
                    <button
                      key={asset.id}
                      type="button"
                      aria-pressed={checked}
                      onClick={() => toggleAssetSelection(asset.id)}
                      className={cn(
                        "relative flex flex-col overflow-hidden rounded-lg border text-left transition-all cursor-pointer",
                        checked
                          ? "border-primary-600 ring-2 ring-primary-600/20"
                          : "border-slate-200 opacity-65 hover:opacity-100",
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-md border",
                          checked
                            ? "border-primary-600 bg-primary-600 text-white"
                            : "border-slate-300 bg-white",
                        )}
                      >
                        {checked ? <Check className="h-4 w-4" /> : null}
                      </span>

                      {asset.url.startsWith("blob:") ||
                      asset.url.startsWith("http") ? (
                        <img
                          src={asset.url}
                          alt={asset.fileName}
                          className="aspect-square w-full object-cover"
                        />
                      ) : (
                        <div
                          className={`flex aspect-square w-full items-center justify-center ${style.bg}`}
                        >
                          <Icon
                            className={`h-10 w-10 ${style.fg}`}
                            strokeWidth={1.5}
                          />
                        </div>
                      )}

                      <div className="bg-white px-2.5 py-2">
                        <p className="truncate text-caption text-slate-900">
                          {asset.fileName}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-lg bg-slate-50 p-4">
            <p className="text-label text-slate-900">
              Thông tin sản phẩm AI sẽ sử dụng
            </p>
            <p className="mt-1 text-caption text-slate-600">
              Giá bán: {formatVnd(selectedProduct.priceVnd)}
              {selectedProduct.offer
                ? ` · Ưu đãi: ${selectedProduct.offer}`
                : ""}
            </p>
            {selectedProduct.facts.length > 0 ? (
              <ul className="mt-2 list-disc space-y-1 pl-5 text-caption text-slate-600">
                {selectedProduct.facts.map((fact, i) => (
                  <li key={i}>{fact}</li>
                ))}
              </ul>
            ) : null}
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-4 md:flex-row md:justify-between">
            <Button
              type="button"
              variant="ghost"
              size="md"
              icon={<ArrowLeft className="h-4 w-4" />}
              onClick={() => setStep(0)}
              className="w-full md:w-auto"
            >
              Quay lại
            </Button>

            <Button
              type="button"
              variant="primary"
              size="md"
              icon={<ArrowRight className="h-4 w-4" />}
              onClick={handleNextFromStep2}
              className="w-full md:w-auto"
            >
              Tiếp tục
            </Button>
          </div>
        </Card>
      ) : null}

      {/* BƯỚC 3: MỤC TIÊU VIDEO & GIỌNG ĐỌC */}
      {step === 2 && selectedProduct ? (
        <Card className="flex flex-col gap-6 p-4 md:p-6">
          <div className="flex flex-col gap-3">
            <div>
              <h3 className="text-h3 text-slate-900">Mục tiêu video</h3>
              <p className="mt-0.5 text-body text-slate-600">
                Chọn phong cách truyền đạt phù hợp với bài đăng của bạn.
              </p>
            </div>

            <div
              role="radiogroup"
              aria-label="Mục tiêu video"
              className="grid grid-cols-1 gap-3 md:grid-cols-3"
            >
              {VIDEO_GOALS.map((item) => {
                const Icon = item.icon;
                const active = goal === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setGoal(item.id)}
                    className={cn(
                      "flex flex-col gap-2 rounded-lg border p-4 text-left transition-colors cursor-pointer",
                      active
                        ? "border-primary-600 bg-primary-50/50 ring-1 ring-primary-600"
                        : "border-slate-200 bg-white hover:border-slate-300",
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-9 w-9 items-center justify-center rounded-md",
                        active
                          ? "bg-primary-600 text-white"
                          : "bg-slate-100 text-slate-600",
                      )}
                      aria-hidden="true"
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <p className="text-label text-slate-900">{item.title}</p>
                    <p className="text-caption text-slate-600">
                      {item.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <Volume2 className="h-4 w-4 text-primary-600" aria-hidden="true" />
              <h3 className="text-h3 text-slate-900">Giọng đọc thuyết minh</h3>
            </div>

            <div
              role="radiogroup"
              aria-label="Giọng đọc thuyết minh"
              className="grid grid-cols-1 gap-3 md:grid-cols-2"
            >
              {VOICE_OPTIONS.map((opt) => {
                const active = voice === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setVoice(opt.id)}
                    className={cn(
                      "flex items-start justify-between gap-3 rounded-lg border p-3.5 text-left transition-colors cursor-pointer",
                      active
                        ? "border-primary-600 bg-primary-50/50 ring-1 ring-primary-600"
                        : "border-slate-200 bg-white hover:border-slate-300",
                    )}
                  >
                    <div>
                      <p className="text-label text-slate-900">{opt.title}</p>
                      <p className="mt-0.5 text-caption text-slate-600">
                        {opt.subtitle}
                      </p>
                    </div>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                        active
                          ? "border-primary-600 bg-primary-600 text-white"
                          : "border-slate-300 bg-white",
                      )}
                    >
                      {active ? <Check className="h-3.5 w-3.5" /> : null}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-4 md:flex-row md:justify-between">
            <Button
              type="button"
              variant="ghost"
              size="md"
              disabled={submitting}
              icon={<ArrowLeft className="h-4 w-4" />}
              onClick={() => setStep(1)}
              className="w-full md:w-auto"
            >
              Quay lại
            </Button>

            <Button
              type="button"
              variant="primary"
              size="md"
              loading={submitting}
              icon={<Sparkles className="h-4 w-4" />}
              onClick={() => {
                void handleGenerateScripts();
              }}
              className="w-full md:w-auto"
            >
              {submitting ? "Đang tạo kịch bản..." : "Tạo kịch bản AI"}
            </Button>
          </div>
        </Card>
      ) : null}

      {/* D12: Chưa đủ điều kiện tạo kịch bản */}
      <Modal
        open={notReadyOpen}
        onClose={() => setNotReadyOpen(false)}
        title="Chưa đủ điều kiện tạo kịch bản"
        size="sm"
        footer={
          <div className="flex w-full flex-col-reverse gap-2 md:flex-row md:justify-end">
            <Button
              type="button"
              variant="ghost"
              size="md"
              onClick={() => setNotReadyOpen(false)}
            >
              Đóng
            </Button>
            {selectedProduct ? (
              <LinkButton
                href={`/products/${selectedProduct.id}`}
                variant="primary"
                size="md"
                onClick={() => setNotReadyOpen(false)}
              >
                Tải ảnh lên ngay
              </LinkButton>
            ) : null}
          </div>
        }
      >
        <div className="flex items-start gap-3">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-warning-bg text-warning"
            aria-hidden="true"
          >
            <AlertTriangle className="h-5 w-5" />
          </span>
          <p className="text-body text-slate-600">
            Sản phẩm cần có ít nhất 1 ảnh trước khi AI có thể viết kịch bản và
            dựng video quảng cáo.
          </p>
        </div>
      </Modal>

      {/* D11: Hết lượt AI hôm nay */}
      <Modal
        open={outOfCreditsOpen}
        onClose={() => setOutOfCreditsOpen(false)}
        title="Hết lượt AI hôm nay"
        size="sm"
        footer={
          <div className="flex w-full flex-col-reverse gap-2 md:flex-row md:justify-end">
            <Button
              type="button"
              variant="ghost"
              size="md"
              onClick={() => setOutOfCreditsOpen(false)}
            >
              Đóng
            </Button>
            <LinkButton
              href="/account"
              variant="primary"
              size="md"
              onClick={() => setOutOfCreditsOpen(false)}
            >
              Xem gói sử dụng
            </LinkButton>
          </div>
        }
      >
        <div className="flex items-start gap-3">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-warning-bg text-warning"
            aria-hidden="true"
          >
            <Sparkles className="h-5 w-5" />
          </span>
          <p className="text-body text-slate-600">
            Bạn đã dùng hết 3 lượt tạo kịch bản AI miễn phí trong hôm nay. Lượt
            mới sẽ được làm mới vào 00:00 ngày mai.
          </p>
        </div>
      </Modal>
    </div>
  );
}
