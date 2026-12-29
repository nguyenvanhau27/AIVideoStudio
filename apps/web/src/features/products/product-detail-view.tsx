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
import { MOCK_PRODUCTS } from "@/lib/mock";
import type { ProductItem } from "@/lib/types";

export type ProductDetailInitialState =
  | "default"
  | "loading"
  | "empty"
  | "uploading"
  | "info"
  | "edit"
  | "video"
  | "video-empty";

type VisualTone = "navy" | "cream" | "sage" | "amber" | "slate";

interface GalleryAsset {
  id: string;
  fileName: string;
  caption: string;
  tone: VisualTone;
  previewUrl?: string;
}

interface ProductVideoSummary {
  id: string;
  title: string;
  createdAtLabel: string;
  durationSec: number;
  status: "approved" | "review" | "rendering";
  tone: VisualTone;
}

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

const INITIAL_SAMPLE_GALLERY: GalleryAsset[] = [
  {
    id: "ast-01",
    fileName: "ao-thun-cotton-mat-truoc.jpg",
    caption: "Mặt trước sản phẩm",
    tone: "navy",
  },
  {
    id: "ast-02",
    fileName: "ao-thun-cotton-form-dang.jpg",
    caption: "Phom dáng thực tế",
    tone: "cream",
  },
  {
    id: "ast-03",
    fileName: "ao-thun-cotton-chat-vai.jpg",
    caption: "Cận cảnh chất vải",
    tone: "sage",
  },
  {
    id: "ast-04",
    fileName: "ao-thun-cotton-co-ao.jpg",
    caption: "Chi tiết cổ áo & đường may",
    tone: "amber",
  },
  {
    id: "ast-05",
    fileName: "ao-thun-cotton-bang-mau.jpg",
    caption: "Bảng màu đầy đủ",
    tone: "slate",
  },
];

const INITIAL_SAMPLE_VIDEOS: ProductVideoSummary[] = [
  {
    id: "proj-01",
    title: "Áo thun cotton nam · Kịch bản 1",
    createdAtLabel: "24/09/2025",
    durationSec: 22,
    status: "approved",
    tone: "navy",
  },
  {
    id: "proj-03",
    title: "Áo thun cotton nam · Kịch bản 2",
    createdAtLabel: "23/09/2025",
    durationSec: 18,
    status: "review",
    tone: "cream",
  },
];

function AssetVisual({
  asset,
  size = "card",
}: {
  asset: GalleryAsset;
  size?: "card" | "lightbox";
}) {
  if (asset.previewUrl) {
    return (
      <img
        src={asset.previewUrl}
        alt={asset.fileName}
        className={
          size === "lightbox"
            ? "max-h-[70vh] w-auto rounded-lg object-contain"
            : "h-full w-full object-cover"
        }
      />
    );
  }

  const style = TONE_STYLES[asset.tone];
  const Icon = style.icon;

  return (
    <div
      className={`flex h-full w-full flex-col items-center justify-center gap-2 ${style.bg}`}
      aria-hidden="true"
    >
      <Icon
        className={size === "lightbox" ? `h-24 w-24 ${style.fg}` : `h-10 w-10 ${style.fg}`}
        strokeWidth={1.5}
      />
      {size === "lightbox" ? (
        <span className="text-body text-slate-600">{asset.caption}</span>
      ) : null}
    </div>
  );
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

  const [loading, setLoading] = useState(initialState === "loading");
  const [activeTab, setActiveTab] = useState<string>(() => {
    if (initialState === "info" || initialState === "edit") return "info";
    if (initialState === "video" || initialState === "video-empty") {
      return "video";
    }
    return "images";
  });

  const [product, setProduct] = useState<ProductItem>(() => {
    const matched = MOCK_PRODUCTS.find((p) => p.id === productId);
    return (
      matched ?? {
        id: productId,
        workspaceId: "ws-hoamai-01",
        name: "Áo thun cotton nam form rộng",
        priceVnd: 189000,
        offer: "Giảm 15% cho đơn từ 2 sản phẩm trong hôm nay.",
        facts: [
          "Chất liệu 100% cotton 2 chiều dày dặn, thấm hút mồ hôi.",
          "Form rộng thoải mái, giữ dáng tốt sau nhiều lần giặt.",
          "Đủ 4 size M, L, XL, XXL và 5 màu cơ bản.",
        ],
        createdAt: "2026-12-20T08:30:00.000Z",
      }
    );
  });

  // Gallery state
  const [assets, setAssets] = useState<GalleryAsset[]>(() =>
    initialState === "empty" ? [] : INITIAL_SAMPLE_GALLERY,
  );
  const [uploading, setUploading] = useState(initialState === "uploading");
  const [uploadProgress, setUploadProgress] = useState(
    initialState === "uploading" ? 65 : 0,
  );
  const [dragOverZone, setDragOverZone] = useState(false);
  const [draggedAssetId, setDraggedAssetId] = useState<string | null>(null);
  const [deleteAssetTarget, setDeleteAssetTarget] =
    useState<GalleryAsset | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // Info & Edit state
  const [editingInfo, setEditingInfo] = useState(initialState === "edit");
  const [savingInfo, setSavingInfo] = useState(false);
  const [editName, setEditName] = useState(product.name);
  const [editPrice, setEditPrice] = useState(
    product.priceVnd != null ? String(product.priceVnd) : "",
  );
  const [editOffer, setEditOffer] = useState(product.offer ?? "");
  const [editFacts, setEditFacts] = useState<string[]>(
    product.facts.length > 0 ? [...product.facts] : [""],
  );
  const [nameError, setNameError] = useState<string | undefined>();
  const [priceError, setPriceError] = useState<string | undefined>();
  const [offerError, setOfferError] = useState<string | undefined>();

  // Videos tab state
  const [videos] = useState<ProductVideoSummary[]>(() =>
    initialState === "video-empty" ? [] : INITIAL_SAMPLE_VIDEOS,
  );

  useEffect(() => {
    let active = true;
    void dataClient.getProduct(productId).then((found) => {
      if (!active) return;
      if (found) {
        setProduct(found);
        setEditName(found.name);
        setEditPrice(found.priceVnd != null ? String(found.priceVnd) : "");
        setEditOffer(found.offer ?? "");
        setEditFacts(found.facts.length > 0 ? [...found.facts] : [""]);
      }
      if (initialState === "loading") {
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [productId, initialState]);

  // Keyboard navigation for Lightbox D15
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
      const files = Array.from(fileList);
      if (files.length === 0) return;

      const remainingSlots = Math.max(0, 20 - assets.length);
      if (remainingSlots === 0) {
        toasts.uploadedAssets(0, files.length);
        return;
      }

      setUploading(true);
      setUploadProgress(35);

      const tones: VisualTone[] = ["navy", "cream", "sage", "amber", "slate"];
      const validFiles: File[] = [];
      let failedCount = 0;

      for (const file of files) {
        const isImage = ["image/jpeg", "image/png", "image/webp"].includes(
          file.type,
        );
        const withinSize = file.size <= 10 * 1024 * 1024;
        if (!isImage || !withinSize || validFiles.length >= remainingSlots) {
          failedCount += 1;
        } else {
          validFiles.push(file);
        }
      }

      setUploadProgress(75);
      await new Promise((resolve) => setTimeout(resolve, 400));

      const added: GalleryAsset[] = validFiles.map((file, idx) => ({
        id: `ast-${Date.now()}-${idx}`,
        fileName: file.name,
        caption: file.name,
        tone: tones[(assets.length + idx) % tones.length] ?? "navy",
        previewUrl: URL.createObjectURL(file),
      }));

      setAssets((prev) => [...prev, ...added]);
      setUploadProgress(100);
      setUploading(false);
      toasts.uploadedAssets(added.length, files.length);

      if (failedCount === 0 && fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    },
    [assets.length, toasts],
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

  function moveAsset(fromIndex: number, toIndex: number) {
    if (
      toIndex < 0 ||
      toIndex >= assets.length ||
      fromIndex === toIndex
    ) {
      return;
    }
    setAssets((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      if (moved) {
        next.splice(toIndex, 0, moved);
      }
      void dataClient.reorderAssets(
        product.id,
        next.map((item) => item.id),
      );
      return next;
    });
  }

  async function handleConfirmDeleteAsset() {
    if (!deleteAssetTarget) return;
    const target = deleteAssetTarget;
    setDeleteAssetTarget(null);
    await dataClient.deleteAsset(target.id);
    setAssets((prev) => prev.filter((item) => item.id !== target.id));
    toasts.deleted(`Đã xóa ảnh "${target.fileName}".`);
  }

  function startEditingInfo() {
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
    if (savingInfo) return;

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
      setProduct((prev) => ({
        ...prev,
        name: result.data.name,
        priceVnd: result.data.price,
        offer: result.data.offer,
        facts: result.data.facts,
      }));
      setEditingInfo(false);
      toasts.saved("Đã cập nhật thông tin sản phẩm.");
    } finally {
      setSavingInfo(false);
    }
  }

  if (loading) {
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

  const lightboxAsset =
    lightboxIndex !== null ? assets[lightboxIndex] ?? null : null;

  return (
    <div className="flex flex-col gap-6">
      {/* Header & Breadcrumb */}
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

      {/* Tabs */}
      <Tabs
        value={activeTab}
        onChange={setActiveTab}
        tabs={[
          { value: "images", label: `Ảnh (${assets.length}/20)` },
          { value: "info", label: "Thông tin" },
          { value: "video", label: `Video (${videos.length})` },
        ]}
      />

      {/* TAB 1: ẢNH */}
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

          {/* Dropzone Upload */}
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

          {/* Empty Gallery */}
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
                {assets.map((asset, index) => (
                  <Card
                    key={asset.id}
                    draggable
                    onDragStart={() => setDraggedAssetId(asset.id)}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={() => {
                      if (!draggedAssetId || draggedAssetId === asset.id) return;
                      const fromIndex = assets.findIndex(
                        (a) => a.id === draggedAssetId,
                      );
                      moveAsset(fromIndex, index);
                      setDraggedAssetId(null);
                    }}
                    className="group relative flex flex-col overflow-hidden"
                  >
                    {/* Order Badge */}
                    <span className="absolute left-2 top-2 z-10 inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-slate-900/80 px-1.5 text-caption text-white">
                      {index + 1}
                    </span>

                    {/* Image Thumbnail */}
                    <button
                      type="button"
                      aria-label={`Xem lớn ảnh ${index + 1}: ${asset.fileName}`}
                      onClick={() => setLightboxIndex(index)}
                      className="relative aspect-square w-full overflow-hidden bg-slate-100 cursor-pointer"
                    >
                      <AssetVisual asset={asset} size="card" />

                      <span className="absolute inset-0 hidden items-center justify-center bg-slate-900/35 text-white opacity-0 transition-opacity group-hover:opacity-100 md:flex">
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-900/85 px-2.5 py-1 text-caption">
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Xem lớn</span>
                        </span>
                      </span>
                    </button>

                    {/* Footer Controls (Mobile + Desktop) */}
                    <div className="flex items-center justify-between gap-1 border-t border-slate-200 bg-white px-2 py-1.5">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={index === 0}
                          aria-label={`Chuyển ảnh ${index + 1} lên trước`}
                          onClick={() => moveAsset(index, index - 1)}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-35 cursor-pointer md:h-8 md:w-8"
                        >
                          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={index === assets.length - 1}
                          aria-label={`Chuyển ảnh ${index + 1} ra sau`}
                          onClick={() => moveAsset(index, index + 1)}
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
                ))}
              </div>
            </div>
          )}
        </div>
      ) : null}

      {/* TAB 2: THÔNG TIN */}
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
                    Thêm đặc điểm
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

      {/* TAB 3: VIDEO */}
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
            {videos.map((video) => {
              const style = TONE_STYLES[video.tone];
              const Icon = style.icon;
              return (
                <Link key={video.id} href="/review" className="block">
                  <Card interactive className="flex flex-col gap-3 p-4">
                    <div
                      className={`flex aspect-video w-full items-center justify-center rounded-md ${style.bg}`}
                      aria-hidden="true"
                    >
                      <Icon className={`h-10 w-10 ${style.fg}`} strokeWidth={1.5} />
                    </div>

                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-label text-slate-900">
                        {video.title}
                      </h3>
                      <StatusBadge status={video.status} />
                    </div>

                    <div className="flex items-center justify-between text-caption text-slate-500">
                      <span>{video.createdAtLabel}</span>
                      <span>{formatDurationSec(video.durationSec)}</span>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        )
      ) : null}

      {/* D02 Delete Asset Confirmation */}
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

      {/* D15 Image Lightbox Modal */}
      {lightboxAsset && lightboxIndex !== null ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Xem ảnh ${lightboxIndex + 1} trên ${assets.length}`}
          onClick={() => setLightboxIndex(null)}
          className="fixed inset-0 z-50 flex flex-col justify-between bg-slate-900/90 p-4 text-white md:p-6"
        >
          {/* Lightbox Top Bar */}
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

          {/* Lightbox Center Image & Prev/Next */}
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
              <AssetVisual asset={lightboxAsset} size="lightbox" />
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

          {/* Lightbox Bottom Caption */}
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
