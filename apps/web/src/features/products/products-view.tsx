"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CircleX,
  Flame,
  MoreHorizontal,
  Package,
  Plus,
  Search,
  ShoppingBag,
  Thermometer,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  LinkButton,
  Skeleton,
  Tabs,
} from "@/components/ui";
import { useAppToasts } from "@/lib/app-toasts";
import { dataClient } from "@/lib/data-client";
import { formatVnd } from "@/lib/format";
import { MOCK_ASSETS, MOCK_PRODUCTS } from "@/lib/mock";
import type { ProductItem } from "@/lib/types";

export type ProductsInitialState = "default" | "loading" | "empty" | "error";

type VisualTone = "navy" | "cream" | "sage" | "amber";

interface ProductCardItem extends ProductItem {
  imageCount: number;
  tone: VisualTone;
}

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

const SAMPLE_CARDS: ProductCardItem[] = [
  {
    ...(MOCK_PRODUCTS[0] ?? {
      id: "prod-01",
      workspaceId: "ws-hoamai-01",
      name: "Áo thun cotton nam",
      priceVnd: 189000,
      offer: "Giảm 20% + Freeship đơn hôm nay",
      facts: [],
      createdAt: "2026-12-20T08:30:00.000Z",
    }),
    name: "Áo thun cotton nam",
    priceVnd: 189000,
    offer: "Giảm 20% + Freeship đơn hôm nay",
    imageCount: 4,
    tone: "navy",
  },
  {
    ...(MOCK_PRODUCTS[1] ?? {
      id: "prod-02",
      workspaceId: "ws-hoamai-01",
      name: "Túi tote vải canvas",
      priceVnd: 129000,
      offer: "Mua 2 tặng 1 móc khóa thêu tên",
      facts: [],
      createdAt: "2026-12-22T14:15:00.000Z",
    }),
    name: "Túi tote vải canvas",
    priceVnd: 129000,
    offer: "Mua 2 tặng 1 móc khóa thêu tên",
    imageCount: 3,
    tone: "cream",
  },
  {
    ...(MOCK_PRODUCTS[2] ?? {
      id: "prod-03",
      workspaceId: "ws-hoamai-01",
      name: "Bình giữ nhiệt 500ml",
      priceVnd: 249000,
      facts: [],
      createdAt: "2026-12-25T09:00:00.000Z",
    }),
    name: "Bình giữ nhiệt 500ml",
    priceVnd: 249000,
    offer: undefined,
    imageCount: 5,
    tone: "sage",
  },
  {
    id: "prod-04",
    workspaceId: "ws-hoamai-01",
    name: "Nến thơm gỗ tuyết tùng",
    priceVnd: 165000,
    facts: ["Sáp đậu nành tự nhiên", "Hương gỗ tuyết tùng dịu nhẹ"],
    createdAt: "2026-12-26T10:00:00.000Z",
    imageCount: 0,
    tone: "amber",
  },
];

function ProductThumb({ tone }: { tone: VisualTone }) {
  const style = TONE_STYLES[tone];
  const Icon = style.icon;
  return (
    <div
      className={`flex aspect-[4/3] w-full items-center justify-center rounded-md ${style.bg}`}
      aria-hidden="true"
    >
      <Icon className={`h-11 w-11 ${style.fg}`} strokeWidth={1.5} />
    </div>
  );
}

export function ProductsView({
  initialState = "default",
}: {
  initialState?: ProductsInitialState;
}) {
  const toasts = useAppToasts();
  const [viewState, setViewState] =
    useState<ProductsInitialState>(initialState);
  const [items, setItems] = useState<ProductCardItem[]>(SAMPLE_CARDS);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<string>("all");
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProductCardItem | null>(
    null,
  );

  useEffect(() => {
    setViewState(initialState);
  }, [initialState]);

  useEffect(() => {
    if (!openMenuId) return;
    function handleOutsideClick() {
      setOpenMenuId(null);
    }
    window.addEventListener("click", handleOutsideClick);
    return () => window.removeEventListener("click", handleOutsideClick);
  }, [openMenuId]);

  const loadProducts = useCallback(async () => {
    setViewState("loading");
    try {
      const loaded = await dataClient.listProducts();
      if (loaded.length === 0) {
        setItems([]);
        setViewState("empty");
        return;
      }
      const mapped: ProductCardItem[] = loaded.map((prod, idx) => {
        const count = MOCK_ASSETS.filter((a) => a.productId === prod.id).length;
        return {
          ...prod,
          imageCount: count,
          tone: TONE_ORDER[idx % TONE_ORDER.length] ?? "navy",
        };
      });
      setItems(mapped);
      setViewState("default");
    } catch {
      setViewState("error");
      toasts.networkError(() => {
        void loadProducts();
      });
    }
  }, [toasts]);

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);

    try {
      await dataClient.deleteProduct(target.id);
    } catch {
      // Tiếp tục cập nhật giao diện ở chế độ dữ liệu giả
    }

    setItems((prev) => {
      const next = prev.filter((item) => item.id !== target.id);
      if (next.length === 0) {
        setViewState("empty");
      }
      return next;
    });

    toasts.deleted(`Đã xóa "${target.name}".`);
  }

  const readyCount = items.filter((item) => item.imageCount > 0).length;
  const missingImageCount = items.filter((item) => item.imageCount === 0).length;
  const offerCount = items.filter((item) => Boolean(item.offer?.trim())).length;

  const visibleItems = items.filter((product) => {
    const matchesTab =
      activeFilter === "all"
        ? true
        : activeFilter === "ready"
          ? product.imageCount > 0
          : activeFilter === "missing-images"
            ? product.imageCount === 0
            : Boolean(product.offer?.trim());

    const keyword = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !keyword ||
      product.name.toLowerCase().includes(keyword) ||
      Boolean(product.offer?.toLowerCase().includes(keyword)) ||
      product.facts.some((fact) => fact.toLowerCase().includes(keyword));

    return matchesTab && matchesSearch;
  });

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-h1 text-slate-900">Sản phẩm</h2>
          <p className="mt-1 text-body text-slate-600">
            Quản lý danh mục sản phẩm và ảnh quảng cáo của bạn
          </p>
        </div>

        <LinkButton
          href="/products/new"
          variant="primary"
          size="md"
          icon={<Plus className="h-4 w-4" />}
          className="w-full md:w-auto"
        >
          Thêm sản phẩm
        </LinkButton>
      </div>

      {/* Loading State */}
      {viewState === "loading" ? (
        <div
          aria-busy="true"
          aria-label="Đang tải danh sách sản phẩm"
          className="flex flex-col gap-4"
        >
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <Skeleton className="h-10 w-full md:w-72" />
            <Skeleton className="h-10 w-full md:w-96" />
          </div>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6">
            {[1, 2, 3, 4].map((n) => (
              <Card key={n} className="flex flex-col gap-3 p-4">
                <Skeleton className="aspect-[4/3] w-full rounded-md" />
                <Skeleton className="h-5 w-32" />
                <div className="flex items-center justify-between">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-4 w-12" />
                </div>
              </Card>
            ))}
          </div>
        </div>
      ) : null}

      {/* Error State */}
      {viewState === "error" ? (
        <div className="mx-auto mt-4 w-full max-w-md md:mt-8">
          <Card className="flex flex-col gap-4 p-6">
            <div
              role="alert"
              className="flex items-center gap-3 rounded-md border border-danger/30 bg-danger-bg px-4 py-3 text-danger"
            >
              <CircleX className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="text-label">Không tải được dữ liệu</span>
            </div>

            <Button
              variant="outline"
              size="md"
              fullWidth
              onClick={() => {
                void loadProducts();
              }}
            >
              Thử lại
            </Button>
          </Card>
        </div>
      ) : null}

      {/* Empty State */}
      {viewState === "empty" ? (
        <div className="mx-auto mt-4 w-full max-w-md md:mt-8">
          <EmptyState
            icon={<Package className="h-6 w-6" />}
            title="Chưa có sản phẩm nào"
            text="Thêm sản phẩm đầu tiên để tải ảnh và tạo video quảng cáo."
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
      ) : null}

      {/* Default Grid State with Search & Filter */}
      {viewState === "default" ? (
        <>
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="w-full md:max-w-xs">
              <Input
                aria-label="Tìm kiếm sản phẩm"
                placeholder="Tìm tên sản phẩm, ưu đãi..."
                leftIcon={<Search className="h-4 w-4" />}
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />
            </div>

            <Tabs
              value={activeFilter}
              onChange={setActiveFilter}
              tabs={[
                { value: "all", label: `Tất cả (${items.length})` },
                { value: "ready", label: `Sẵn sàng tạo video (${readyCount})` },
                { value: "missing-images", label: `Thiếu ảnh (${missingImageCount})` },
                { value: "has-offer", label: `Có ưu đãi (${offerCount})` },
              ]}
            />
          </div>

          {visibleItems.length === 0 ? (
            <Card className="flex flex-col items-center gap-3 p-8 text-center">
              <p className="text-label text-slate-900">
                Không tìm thấy sản phẩm phù hợp
              </p>
              <p className="text-body text-slate-600">
                Thử đổi từ khóa tìm kiếm hoặc chọn bộ lọc khác.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchQuery("");
                  setActiveFilter("all");
                }}
              >
                Xóa bộ lọc
              </Button>
            </Card>
          ) : (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6">
              {visibleItems.map((product) => {
                const isMenuOpen = openMenuId === product.id;

                return (
                  <Card
                    key={product.id}
                    interactive
                    className="relative flex flex-col gap-3 p-3 md:p-4"
                  >
                    <div className="relative">
                      <Link href={`/products/${product.id}`} className="block">
                        <ProductThumb tone={product.tone} />
                      </Link>

                      {/* Status Badge on Thumbnail */}
                      <div className="pointer-events-none absolute left-2 top-2 flex flex-wrap gap-1">
                        {product.imageCount === 0 ? (
                          <Badge tone="warning">Thiếu ảnh</Badge>
                        ) : product.offer ? (
                          <Badge tone="info">Có ưu đãi</Badge>
                        ) : null}
                      </div>

                      {/* Overflow Menu Button */}
                      <div
                        className="absolute right-2 top-2"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <button
                          type="button"
                          aria-label={`Tùy chọn cho ${product.name}`}
                          aria-expanded={isMenuOpen}
                          aria-haspopup="menu"
                          onClick={() =>
                            setOpenMenuId(isMenuOpen ? null : product.id)
                          }
                          className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-slate-200 bg-white/95 text-slate-600 shadow-sm hover:bg-white hover:text-slate-900 cursor-pointer md:h-8 md:w-8"
                        >
                          <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                        </button>

                        {isMenuOpen ? (
                          <div
                            role="menu"
                            className="absolute right-0 z-20 mt-1 w-36 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
                          >
                            <Link
                              href={`/products/${product.id}`}
                              role="menuitem"
                              onClick={() => setOpenMenuId(null)}
                              className="flex min-h-11 items-center px-3 py-2 text-body text-slate-900 hover:bg-slate-50 md:min-h-9"
                            >
                              Sửa
                            </Link>
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setOpenMenuId(null);
                                setDeleteTarget(product);
                              }}
                              className="flex min-h-11 w-full items-center px-3 py-2 text-left text-body text-danger hover:bg-danger-bg cursor-pointer md:min-h-9"
                            >
                              Xóa
                            </button>
                          </div>
                        ) : null}
                      </div>
                    </div>

                    <Link
                      href={`/products/${product.id}`}
                      className="flex flex-1 flex-col justify-between gap-2"
                    >
                      <h3 className="text-label text-slate-900">{product.name}</h3>
                      <div className="flex items-center justify-between gap-2 text-caption text-slate-500">
                        <span>{formatVnd(product.priceVnd)}</span>
                        <span>{product.imageCount} ảnh</span>
                      </div>
                    </Link>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      ) : null}

      {/* D01 Delete Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          void handleConfirmDelete();
        }}
        title="Xóa sản phẩm?"
        description="Sản phẩm và toàn bộ ảnh đã tải lên sẽ bị xóa. Video đã tạo từ sản phẩm này vẫn được giữ lại."
        confirmLabel="Xóa sản phẩm"
        tone="danger"
      />
    </div>
  );
}