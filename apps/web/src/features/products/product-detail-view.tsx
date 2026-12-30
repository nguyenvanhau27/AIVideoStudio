"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  Film,
  Flame,
  Image as ImageIcon,
  Package,
  Pencil,
  Plus,
  ShoppingBag,
  Sparkles,
  Thermometer,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { ProductInputSchema, toFieldErrors } from "@avs/domain";
import {
  Alert,
  Breadcrumb,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  LinkButton,
  Progress,
  Skeleton,
  StatusBadge,
  Tabs,
  Textarea,
} from "@/components/ui";
import { useAppToasts } from "@/lib/app-toasts";
import { dataClient } from "@/lib/data-client";
import { formatDurationSec, formatVnd } from "@/lib/format";
import type { AssetItem, ProductItem, ProjectItem } from "@/lib/types";

export type ProductDetailInitialState =
  | "default"
  | "loading"
  | "empty"
  | "error"
  | "uploading"
  | "info"
  | "edit"
  | "video"
  | "video-empty";

type VisualTone = "navy" | "cream" | "sage" | "amber" | "slate";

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

function AssetVisual({
  asset,
  tone,
  size = "card",
}: {
  asset: AssetItem;
  tone: VisualTone;
  size?: "card" | "lightbox";
}) {
  if (asset.url.startsWith("blob:") || asset.url.startsWith("http")) {
    return (
      <img
        src={asset.url}
        alt={asset.fileName}
        className={
          size === "lightbox"
            ? "max-h-[70vh] w-auto rounded-lg object-contain"
            : "h-full w-full object-cover"
        }
      />
    );
  }

  const style = TONE_STYLES[tone];
  const Icon = style.icon;

  return (
    <div
      className={`flex h-full w-full flex-col items-center justify-center gap-2 ${style.bg}`}
      aria-hidden="true"
    >
      <Icon
        className={
          size === "lightbox"
            ? `h-24 w-24 ${style.fg}`
            : `h-10 w-10 ${style.fg}`
        }
        strokeWidth={1.5}
      />
      {size === "lightbox" ? (
        <span className="text-body text-slate-600">{asset.fileName}</span>
      ) : null}
    </div>
  );
}

function mapVideoBadgeStatus(
  status: ProjectItem["status"],
): "draft" | "rendering" | "review" | "approved" | "failed" {
  if (status === "awaiting_review") return "review";
  if (status === "awaiting_script" || status === "draft") return "draft";
  return status;
}

export function ProductDetailView({
  productId,
  initialState = "default",
}: {
  productId: string;
  initialState?: ProductDetailInitialState;
}) {
  const toasts = useAppToasts();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [viewState, setViewState] = useState<
    "default" | "loading" | "not-found" | "error"
  >(() => {
    if (initialState === "error") return "error";
    return "loading";
  });

  const [activeTab, setActiveTab] = useState<string>(() => {
    if (initialState === "info" || initialState === "edit") return "info";
    if (initialState === "video" || initialState === "video-empty") {
      return "video";
    }
    return "images";
  });

  const [product, setProduct] = useState<ProductItem | null>(null);
  const [assets, setAssets] = useState<AssetItem[]>([]);
  const [videos, setVideos] = useState<ProjectItem[]>([]);

  // Gallery state
  const [uploading, setUploading] = useState(initialState === "uploading");
  const [uploadProgress, setUploadProgress] = useState(
    initialState === "uploading" ? 65 : 0,
  );
  const [dragOverZone, setDragOverZone] = useState(false);
  const [draggedAssetId, setDraggedAssetId] = useState<string | null>(null);
  const [deleteAssetTarget, setDeleteAssetTarget] = useState<AssetItem | null>(
    null,
  );
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // Info & Edit state
  const [editingInfo, setEditingInfo] = useState(initialState === "edit");
  const [savingInfo, setSavingInfo] = useState(false);
  const [editName, setEditName] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editOffer, setEditOffer] = useState("");
  const [editFacts, setEditFacts] = useState<string[]>([""]);
  const [nameError, setNameError] = useState<string | undefined>();
  const [priceError, setPriceError] = useState<string | undefined>();
  const [offerError, setOfferError] = useState<string | undefined>();

  const loadProductDetail = useCallback(async () => {
    if (initialState === "loading") {
      setViewState("loading");
      return;
    }

    setViewState("loading");
    try {
      const foundProduct = await dataClient.getProduct(productId);
      if (!foundProduct) {
        setProduct(null);
        setViewState("not-found");
        return;
      }

      const [loadedAssets, allProjects] = await Promise.all([
        dataClient.listAssets(foundProduct.id),
        dataClient.listProjects(),
      ]);

      setProduct(foundProduct);
      setEditName(foundProduct.name);
      setEditPrice(
        foundProduct.priceVnd != null ? String(foundProduct.priceVnd) : "",
      );
      setEditOffer(foundProduct.offer ?? "");
      setEditFacts(
        foundProduct.facts.length > 0 ? [...foundProduct.facts] : [""],
      );

      setAssets(initialState === "empty" ? [] : loadedAssets);
      setVideos(
        initialState === "video-empty"
          ? []
          : allProjects.filter((p) => p.productId === foundProduct.id),
      );
      setViewState("default");
    } catch {
      setViewState("error");
      toasts.networkError(() => {
        void loadProductDetail();
      });
    }
  }, [productId, initialState, toasts]);

  useEffect(() => {
    if (initialState === "error") {
      setViewState("error");
      return;
    }
    void loadProductDetail();
  }, [initialState, loadProductDetail]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setLightboxIndex(null);
      } else if (event.key === "ArrowLeft") {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + assets.length) % assets.length,
        );
      } else if (event.key === "ArrowRight") {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % assets.length,
        );
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxIndex, assets.length]);

  const handleUploadFiles = useCallback(
    async (fileList: FileList | File[]) => {
      if (!product) return;
      const files = Array.from(fileList);
      if (files.length === 0) return;

      setUploading(true);
      setUploadProgress(45);

      try {
        const result = await dataClient.uploadAssets(product.id, files);
        setUploadProgress(90);
        const freshAssets = await dataClient.listAssets(product.id);
        setAssets(freshAssets);
        setUploadProgress(100);
        toasts.uploadedAssets(result.uploaded.length, files.length);
      } catch {
        toasts.networkError(() => {
          void handleUploadFiles(files);
        });
      } finally {
        setUploading(false);
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
      }
    },
    [product, toasts],
  );

  function handleFileInputChange(event: ChangeEvent<HTMLInputElement>) {
    if (event.target.files) {
      void handleUploadFiles(event.target.files);
    }
  }

  function handleDropZoneDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragOverZone(false);
    if (event.dataTransfer.files?.length) {
      void handleUploadFiles(event.dataTransfer.files);
    }
  }

  async function moveAsset(fromIndex: number, toIndex: number) {
    if (
      !product ||
      toIndex < 0 ||
      toIndex >= assets.length ||
      fromIndex === toIndex
    ) {
      return;
    }

    const next = [...assets];
    const [moved] = next.splice(fromIndex, 1);
    if (moved) {
      next.splice(toIndex, 0, moved);
    }
    setAssets(next);

    await dataClient.reorderAssets(
      product.id,
      next.map((item) => item.id),
    );
  }

  async function handleConfirmDeleteAsset() {
    if (!deleteAssetTarget || !product) return;
    const target = deleteAssetTarget;
    setDeleteAssetTarget(null);

    await dataClient.deleteAsset(target.id);
    const freshAssets = await dataClient.listAssets(product.id);
    setAssets(freshAssets);
    toasts.deleted(`Đã xóa ảnh "${target.fileName}".`);
  }

  function startEditingInfo() {
    if (!product) return;
    setEditName(product.name);
    setEditPrice(product.priceVnd != null ? String(product.priceVnd) : "");
    setEditOffer(product.offer ?? "");
    setEditFacts(product.facts.length > 0 ? [...product.facts] : [""]);
    setNameError(undefined);
    setPriceError(undefined);
    setOfferError(undefined);
    setEditingInfo(true);
  }

  async function handleSaveInfo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!product || savingInfo) return;

    const trimmedPrice = editPrice.trim();
    let numericPrice: number | undefined;
    if (trimmedPrice) {
      if (!/^-?\d+$/.test(trimmedPrice)) {
        setPriceError("Giá bán phải là số nguyên.");
        return;
      }
      numericPrice = Number(trimmedPrice);
    }

    const cleanedFacts = editFacts.map((f) => f.trim()).filter(Boolean);
    const result = ProductInputSchema.safeParse({
      name: editName,
      price: numericPrice,
      offer: editOffer.trim() ? editOffer : undefined,
      facts: cleanedFacts,
    });

    if (!result.success) {
      const errors = toFieldErrors(result.error);
      setNameError(errors.name);
      setPriceError(errors.price);
      setOfferError(errors.offer);
      return;
    }

    setNameError(undefined);
    setPriceError(undefined);
    setOfferError(undefined);
    setSavingInfo(true);

    try {
      const updated = await dataClient.updateProduct(product.id, {
        name: result.data.name,
        priceVnd: result.data.price,
        offer: result.data.offer,
        facts: result.data.facts,
      });
      setProduct(updated);
      setEditingInfo(false);
      toasts.saved("Đã cập nhật thông tin sản phẩm.");
    } catch {
      toasts.networkError(() => {
        // Cho phép bấm Lưu lại
      });
    } finally {
      setSavingInfo(false);
    }
  }

  if (viewState === "loading") {
    return (
      <div className="flex flex-col gap-6" aria-busy="true">
        <Skeleton className="h-5 w-48" />
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-2">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-5 w-40" />
          </div>
          <Skeleton className="h-10 w-36" />
        </div>
        <Skeleton className="h-10 w-72" />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <Skeleton key={n} className="aspect-square w-full rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (viewState === "error") {
    return (
      <div className="mx-auto mt-6 w-full max-w-md md:mt-12">
        <Card className="flex flex-col gap-4 p-6">
          <Alert tone="danger" title="Không tải được thông tin sản phẩm" />
          <Button
            type="button"
            variant="outline"
            size="md"
            fullWidth
            onClick={() => {
              void loadProductDetail();
            }}
          >
            Thử lại
          </Button>
        </Card>
      </div>
    );
  }

  if (viewState === "not-found" || !product) {
    return (
      <div className="mx-auto mt-6 w-full max-w-md md:mt-12">
        <EmptyState
          icon={<Package className="h-6 w-6" />}
          title="Không tìm thấy sản phẩm"
          text="Sản phẩm này không tồn tại hoặc đã bị xóa khỏi danh mục của bạn."
          action={
            <LinkButton href="/products" variant="primary" size="md">
              Về danh sách sản phẩm
            </LinkButton>
          }
        />
      </div>
    );
  }

  const lightboxAsset =
    lightboxIndex !== null ? assets[lightboxIndex] ?? null : null;
  const lightboxTone =
    lightboxIndex !== null
      ? (TONE_ORDER[lightboxIndex % TONE_ORDER.length] ?? "navy")
      : "navy";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="flex flex-col gap-2">
          <Breadcrumb
            items={[
              { label: "Sản phẩm", href: "/products" },
              { label: product.name },
            ]}
          />
          <h2 className="text-h1 text-slate-900">{product.name}</h2>
          <div className="flex flex-wrap items-center gap-2 text-body text-slate-600">
            <span className="text-label text-slate-900">
              {formatVnd(product.priceVnd)}
            </span>
            {product.offer ? (
              <>
                <span aria-hidden="true">·</span>
                <span>{product.offer}</span>
              </>
            ) : null}
          </div>
        </div>

        <LinkButton
          href={`/studio?productId=${product.id}`}
          variant="primary"
          size="md"
          icon={<Sparkles className="h-4 w-4" />}
          className="w-full md:w-auto"
        >
          Tạo video
        </LinkButton>
      </div>

      <Tabs
        value={activeTab}
        onChange={setActiveTab}
        tabs={[
          { value: "images", label: `Ảnh (${assets.length}/20)` },
          { value: "info", label: "Thông tin" },
          { value: "video", label: `Video (${videos.length})` },
        ]}
      />

      {activeTab === "images" ? (
        <div className="flex flex-col gap-6">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="hidden"
            onChange={handleFileInputChange}
          />

          <div
            role="button"
            tabIndex={0}
            aria-label="Tải ảnh sản phẩm lên"
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            onDragOver={(event) => {
              event.preventDefault();
              setDragOverZone(true);
            }}
            onDragLeave={() => setDragOverZone(false)}
            onDrop={handleDropZoneDrop}
            className={`flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed p-6 text-center transition-colors cursor-pointer ${
              dragOverZone
                ? "border-primary-600 bg-primary-50/70"
                : "border-slate-300 bg-white hover:border-primary-600 hover:bg-slate-50"
            }`}
          >
            <span
              className="flex h-11 w-11 items-center justify-center rounded-full bg-primary-50 text-primary-600"
              aria-hidden="true"
            >
              <Upload className="h-5 w-5" />
            </span>

            <div className="flex flex-col gap-1">
              <p className="text-label text-slate-900">
                Kéo thả ảnh vào đây hoặc bấm để chọn tệp
              </p>
              <p className="text-caption text-slate-500">
                Hỗ trợ JPG, PNG, WebP · Tối đa 10 MB/ảnh · Tối đa 20 ảnh (
                {assets.length}/20)
              </p>
            </div>

            {uploading ? (
              <div
                className="mt-2 w-full max-w-xs"
                onClick={(event) => event.stopPropagation()}
              >
                <div className="mb-1 flex items-center justify-between text-caption">
                  <span className="text-slate-600">Đang tải ảnh lên...</span>
                  <span className="text-label text-primary-600">
                    {uploadProgress}%
                  </span>
                </div>
                <Progress value={uploadProgress} />
              </div>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={assets.length >= 20}
                onClick={(event) => {
                  event.stopPropagation();
                  fileInputRef.current?.click();
                }}
              >
                Chọn ảnh từ máy
              </Button>
            )}
          </div>

          {assets.length === 0 ? (
            <EmptyState
              icon={<ImageIcon className="h-6 w-6" />}
              title="Chưa có ảnh sản phẩm"
              text="Tải lên từ 1 đến 20 ảnh rõ nét để AI tạo kịch bản và dựng video."
              action={
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  icon={<Upload className="h-4 w-4" />}
                  onClick={() => fileInputRef.current?.click()}
                >
                  Tải ảnh lên
                </Button>
              }
            />
          ) : (
            <div className="flex flex-col gap-3">
              <p className="text-caption text-slate-500">
                Kéo thả thẻ ảnh hoặc dùng nút mũi tên để sắp xếp thứ tự xuất
                hiện trong video.
              </p>

              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                {assets.map((asset, index) => {
                  const tone = TONE_ORDER[index % TONE_ORDER.length] ?? "navy";
                  return (
                    <Card
                      key={asset.id}
                      draggable
                      onDragStart={() => setDraggedAssetId(asset.id)}
                      onDragOver={(event) => event.preventDefault()}
                      onDrop={() => {
                        if (!draggedAssetId || draggedAssetId === asset.id) {
                          return;
                        }
                        const fromIndex = assets.findIndex(
                          (a) => a.id === draggedAssetId,
                        );
                        void moveAsset(fromIndex, index);
                        setDraggedAssetId(null);
                      }}
                      className="group relative flex flex-col overflow-hidden"
                    >
                      <span className="absolute left-2 top-2 z-10 inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-slate-900/80 px-1.5 text-caption text-white">
                        {index + 1}
                      </span>

                      <button
                        type="button"
                        aria-label={`Xem lớn ảnh ${index + 1}: ${asset.fileName}`}
                        onClick={() => setLightboxIndex(index)}
                        className="relative aspect-square w-full overflow-hidden bg-slate-100 cursor-pointer"
                      >
                        <AssetVisual asset={asset} tone={tone} size="card" />

                        <span className="absolute inset-0 hidden items-center justify-center bg-slate-900/35 text-white opacity-0 transition-opacity group-hover:opacity-100 md:flex">
                          <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-900/85 px-2.5 py-1 text-caption">
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Xem lớn</span>
                          </span>
                        </span>
                      </button>

                      <div className="flex items-center justify-between gap-1 border-t border-slate-200 bg-white px-2 py-1.5">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={index === 0}
                            aria-label={`Chuyển ảnh ${index + 1} lên trước`}
                            onClick={() => void moveAsset(index, index - 1)}
                            className="inline-flex h-11 w-11 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-35 cursor-pointer md:h-8 md:w-8"
                          >
                            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={index === assets.length - 1}
                            aria-label={`Chuyển ảnh ${index + 1} ra sau`}
                            onClick={() => void moveAsset(index, index + 1)}
                            className="inline-flex h-11 w-11 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-35 cursor-pointer md:h-8 md:w-8"
                          >
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>

                        <button
                          type="button"
                          aria-label={`Xóa ảnh ${index + 1}`}
                          onClick={() => setDeleteAssetTarget(asset)}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-md text-slate-500 hover:bg-danger-bg hover:text-danger cursor-pointer md:h-8 md:w-8"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : null}

      {activeTab === "info" ? (
        <Card className="mx-auto w-full max-w-2xl p-4 md:p-6">
          {editingInfo ? (
            <form
              onSubmit={(event) => {
                void handleSaveInfo(event);
              }}
              noValidate
              className="flex flex-col gap-5"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-h3 text-slate-900">
                  Chỉnh sửa thông tin sản phẩm
                </h3>
              </div>

              <Input
                label="Tên sản phẩm"
                required
                value={editName}
                disabled={savingInfo}
                error={nameError}
                onChange={(event) => {
                  setEditName(event.target.value);
                  if (nameError) setNameError(undefined);
                }}
              />

              <Input
                label="Giá bán (VNĐ)"
                inputMode="numeric"
                placeholder="189000"
                helper="Để trống nếu không muốn nêu giá trong video."
                value={editPrice}
                disabled={savingInfo}
                error={priceError}
                onChange={(event) => {
                  setEditPrice(event.target.value);
                  if (priceError) setPriceError(undefined);
                }}
              />

              <Textarea
                label="Ưu đãi hoặc khuyến mãi"
                rows={2}
                maxLength={300}
                value={editOffer}
                disabled={savingInfo}
                error={offerError}
                onChange={(event) => {
                  setEditOffer(event.target.value);
                  if (offerError) setOfferError(undefined);
                }}
              />

              <div className="flex flex-col gap-3">
                <span className="text-label text-slate-900">
                  Đặc điểm nổi bật
                </span>

                {editFacts.map((fact, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <div className="min-w-0 flex-1">
                      <Input
                        aria-label={`Đặc điểm nổi bật ${idx + 1}`}
                        value={fact}
                        disabled={savingInfo}
                        onChange={(event) =>
                          setEditFacts((prev) =>
                            prev.map((item, i) =>
                              i === idx ? event.target.value : item,
                            ),
                          )
                        }
                      />
                    </div>
                    <button
                      type="button"
                      disabled={savingInfo}
                      aria-label={`Xóa đặc điểm ${idx + 1}`}
                      onClick={() =>
                        setEditFacts((prev) =>
                          prev.length <= 1
                            ? [""]
                            : prev.filter((_, i) => i !== idx),
                        )
                      }
                      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer md:h-10 md:w-10"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}

                <div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={savingInfo || editFacts.length >= 20}
                    icon={<Plus className="h-4 w-4" />}
                    onClick={() => setEditFacts((prev) => [...prev, ""])}
                  >
                    + Thêm đặc điểm
                  </Button>
                </div>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-4 md:flex-row md:justify-end">
                <Button
                  type="button"
                  variant="ghost"
                  size="md"
                  disabled={savingInfo}
                  onClick={() => setEditingInfo(false)}
                >
                  Hủy
                </Button>
                <Button
                  type="submit"
                  variant="secondary"
                  size="md"
                  loading={savingInfo}
                  icon={<Check className="h-4 w-4" />}
                >
                  Lưu thay đổi
                </Button>
              </div>
            </form>
          ) : (
            <div className="flex flex-col gap-5">
              <div className="flex items-center justify-between gap-4">
                <h3 className="text-h3 text-slate-900">Thông tin sản phẩm</h3>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  icon={<Pencil className="h-4 w-4" />}
                  onClick={startEditingInfo}
                >
                  Chỉnh sửa
                </Button>
              </div>

              <dl className="divide-y divide-slate-200">
                <div className="py-3">
                  <dt className="text-caption text-slate-500">Tên sản phẩm</dt>
                  <dd className="mt-1 text-body text-slate-900">
                    {product.name}
                  </dd>
                </div>

                <div className="py-3">
                  <dt className="text-caption text-slate-500">Giá bán</dt>
                  <dd className="mt-1 text-body text-slate-900">
                    {formatVnd(product.priceVnd)}
                  </dd>
                </div>

                <div className="py-3">
                  <dt className="text-caption text-slate-500">
                    Ưu đãi hoặc khuyến mãi
                  </dt>
                  <dd className="mt-1 text-body text-slate-900">
                    {product.offer || "Không có"}
                  </dd>
                </div>

                <div className="pt-3">
                  <dt className="text-caption text-slate-500">
                    Đặc điểm nổi bật ({product.facts.length})
                  </dt>
                  <dd className="mt-2">
                    {product.facts.length === 0 ? (
                      <p className="text-body text-slate-500">
                        Chưa có đặc điểm nào.
                      </p>
                    ) : (
                      <ul className="list-disc space-y-1.5 pl-5 text-body text-slate-900">
                        {product.facts.map((fact, idx) => (
                          <li key={idx}>{fact}</li>
                        ))}
                      </ul>
                    )}
                  </dd>
                </div>
              </dl>
            </div>
          )}
        </Card>
      ) : null}

      {activeTab === "video" ? (
        videos.length === 0 ? (
          <EmptyState
            icon={<Film className="h-6 w-6" />}
            title="Chưa có video nào cho sản phẩm này"
            text="Dùng ảnh và thông tin sản phẩm đã lưu để tạo video quảng cáo đầu tiên."
            action={
              <LinkButton
                href={`/studio?productId=${product.id}`}
                variant="secondary"
                size="md"
                icon={<Sparkles className="h-4 w-4" />}
              >
                Tạo video ngay
              </LinkButton>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {videos.map((video, idx) => {
              const tone = TONE_ORDER[idx % TONE_ORDER.length] ?? "navy";
              const style = TONE_STYLES[tone];
              const Icon = style.icon;
              const targetHref =
                video.status === "awaiting_review" ||
                video.status === "approved"
                  ? `/review/${video.id}`
                  : `/studio/${video.id}`;

              return (
                <Link key={video.id} href={targetHref} className="block">
                  <Card interactive className="flex flex-col gap-3 p-4">
                    <div
                      className={`flex aspect-video w-full items-center justify-center rounded-md ${style.bg}`}
                      aria-hidden="true"
                    >
                      <Icon
                        className={`h-10 w-10 ${style.fg}`}
                        strokeWidth={1.5}
                      />
                    </div>

                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-label text-slate-900">
                        {video.selectedScript?.title ?? video.productName}
                      </h3>
                      <StatusBadge
                        status={mapVideoBadgeStatus(video.status)}
                      />
                    </div>

                    <div className="flex items-center justify-between text-caption text-slate-500">
                      <span>Lần dựng #{Math.max(1, video.renderCount)}</span>
                      <span>
                        {formatDurationSec(video.job?.durationSec ?? 20)}
                      </span>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        )
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteAssetTarget)}
        onClose={() => setDeleteAssetTarget(null)}
        onConfirm={() => {
          void handleConfirmDeleteAsset();
        }}
        title="Xóa ảnh này?"
        description="Ảnh sẽ bị xóa khỏi sản phẩm. Video đã dựng trước đó không bị ảnh hưởng."
        confirmLabel="Xóa ảnh"
        tone="danger"
      />

      {lightboxAsset && lightboxIndex !== null ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Xem ảnh ${lightboxIndex + 1} trên ${assets.length}`}
          onClick={() => setLightboxIndex(null)}
          className="fixed inset-0 z-50 flex flex-col justify-between bg-slate-900/90 p-4 text-white md:p-6"
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="mx-auto flex w-full max-w-4xl items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3">
              <span className="rounded-md bg-white/15 px-2.5 py-1 text-label">
                {lightboxIndex + 1}/{assets.length}
              </span>
              <span className="truncate text-body text-slate-200">
                {lightboxAsset.fileName}
              </span>
            </div>

            <button
              type="button"
              aria-label="Đóng xem ảnh"
              onClick={() => setLightboxIndex(null)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-md bg-white/10 text-white hover:bg-white/20 cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div
            onClick={(event) => event.stopPropagation()}
            className="mx-auto flex w-full max-w-4xl flex-1 items-center justify-between gap-3 py-4"
          >
            <button
              type="button"
              disabled={assets.length <= 1}
              aria-label="Ảnh trước"
              onClick={() =>
                setLightboxIndex(
                  (lightboxIndex - 1 + assets.length) % assets.length,
                )
              }
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 disabled:opacity-30 cursor-pointer"
            >
              <ChevronLeft className="h-6 w-6" aria-hidden="true" />
            </button>

            <div className="flex h-full max-h-[70vh] flex-1 items-center justify-center overflow-hidden rounded-xl bg-white p-4">
              <AssetVisual
                asset={lightboxAsset}
                tone={lightboxTone}
                size="lightbox"
              />
            </div>

            <button
              type="button"
              disabled={assets.length <= 1}
              aria-label="Ảnh tiếp theo"
              onClick={() =>
                setLightboxIndex((lightboxIndex + 1) % assets.length)
              }
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 disabled:opacity-30 cursor-pointer"
            >
              <ChevronRight className="h-6 w-6" aria-hidden="true" />
            </button>
          </div>

          <div
            onClick={(event) => event.stopPropagation()}
            className="mx-auto flex w-full max-w-4xl items-center justify-center text-caption text-slate-300"
          >
            <span>Dùng phím mũi tên trái/phải để chuyển ảnh · Esc để đóng</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
