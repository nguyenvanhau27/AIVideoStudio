"use client";

import Link from "next/link";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Film,
  Plus,
  Trash2,
} from "lucide-react";
import {
  Alert,
  Badge,
  Breadcrumb,
  Button,
  Card,
  Input,
  StatusBadge,
  Textarea,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import type {
  AssetItem,
  ProductItem,
  ProjectItem,
  ScriptSceneItem,
} from "@/lib/types";
import {
  LONG_SCENE_WORD_THRESHOLD,
  TONE_ORDER,
  TONE_STYLES,
  countWords,
  estimateDurationSec,
  estimateSceneSec,
  mapStatusBadge,
} from "./studio-helpers";

export function ScriptEditor({
  project,
  product,
  assets,
  title,
  scenes,
  titleError,
  sceneErrors,
  savingDraft,
  queuingRender,
  onTitleChange,
  onSceneChange,
  onMoveScene,
  onAddScene,
  onRequestDeleteScene,
  onOpenAssetPicker,
  onSaveDraft,
  onRequestRender,
  onSwitchToRender,
  onBackToChoose,
}: {
  project: ProjectItem;
  product: ProductItem;
  assets: AssetItem[];
  title: string;
  scenes: ScriptSceneItem[];
  titleError?: string;
  sceneErrors: Record<number, string>;
  savingDraft: boolean;
  queuingRender: boolean;
  onTitleChange: (value: string) => void;
  onSceneChange: (
    index: number,
    patch: Partial<
      Pick<ScriptSceneItem, "narration" | "onScreenText" | "assetId">
    >,
  ) => void;
  onMoveScene: (fromIndex: number, toIndex: number) => void;
  onAddScene: () => void;
  onRequestDeleteScene: (index: number) => void;
  onOpenAssetPicker: (index: number) => void;
  onSaveDraft: () => void;
  onRequestRender: () => void;
  onSwitchToRender: () => void;
  onBackToChoose: () => void;
}) {
  const estimatedSec = estimateDurationSec(scenes);

  return (
    <>
      <div className="flex flex-col gap-3">
        <Breadcrumb
          items={[
            { label: "Tạo video", href: "/studio" },
            { label: product.name },
            { label: "Sửa kịch bản" },
          ]}
        />

        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-h1 text-slate-900">Sửa kịch bản</h2>
              <StatusBadge status={mapStatusBadge(project.status)} />
            </div>
            <p className="mt-1 text-body text-slate-600">
              Chỉnh lời thoại, chữ trên màn hình và thứ tự cảnh trước khi dựng
              video 9:16.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {project.renderCount > 0 ? (
              <Button
                type="button"
                variant="secondary"
                size="md"
                icon={<Film className="h-4 w-4" />}
                onClick={onSwitchToRender}
              >
                Xem tiến trình dựng
              </Button>
            ) : null}

            <Button
              type="button"
              variant="outline"
              size="md"
              icon={<ArrowLeft className="h-4 w-4" />}
              onClick={onBackToChoose}
            >
              Đổi phương án khác
            </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Cột trái: Tiêu đề & Danh sách cảnh */}
        <div className="flex flex-col gap-4 lg:col-span-2">
          <Card className="p-4 md:p-5">
            <Input
              label="Tiêu đề kịch bản"
              required
              maxLength={120}
              value={title}
              error={titleError}
              onChange={(event) => onTitleChange(event.target.value)}
            />
          </Card>

          {scenes.map((scene, idx) => {
            const selectedAsset =
              assets.find((a) => a.id === scene.assetId) ??
              assets[idx % Math.max(1, assets.length)];
            const tone = TONE_ORDER[idx % TONE_ORDER.length] ?? "navy";
            const toneStyle = TONE_STYLES[tone];
            const ToneIcon = toneStyle.icon;

            const wordCount = countWords(scene.narration);
            const sceneDurationSec = estimateSceneSec(scene.narration);
            const isSceneTooLong = wordCount > LONG_SCENE_WORD_THRESHOLD;

            return (
              <Card
                key={scene.id}
                className={cn(
                  "flex flex-col gap-4 p-4 md:p-5",
                  isSceneTooLong ? "border-warning/60" : undefined,
                )}
              >
                <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="info">Cảnh {idx + 1}</Badge>
                    <span className="text-caption text-slate-500">
                      ~{sceneDurationSec} giây · {wordCount} từ
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      aria-label={`Chuyển cảnh ${idx + 1} lên trên`}
                      onClick={() => onMoveScene(idx, idx - 1)}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-35 cursor-pointer md:h-8 md:w-8"
                    >
                      <ArrowUp className="h-4 w-4" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      disabled={idx === scenes.length - 1}
                      aria-label={`Chuyển cảnh ${idx + 1} xuống dưới`}
                      onClick={() => onMoveScene(idx, idx + 1)}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-35 cursor-pointer md:h-8 md:w-8"
                    >
                      <ArrowDown className="h-4 w-4" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      disabled={scenes.length <= 1}
                      aria-label={`Xóa cảnh ${idx + 1}`}
                      onClick={() => onRequestDeleteScene(idx)}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-md text-slate-500 hover:bg-danger-bg hover:text-danger disabled:opacity-35 cursor-pointer md:h-8 md:w-8"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {isSceneTooLong ? (
                  <Alert
                    tone="warning"
                    title="Cảnh này khá dài (trên 13 giây). Nên tách thành 2 cảnh hoặc rút gọn lời thoại để người xem dễ theo dõi."
                  />
                ) : null}

                <div className="flex flex-col gap-4 md:flex-row">
                  <div className="flex shrink-0 flex-col gap-2 md:w-28">
                    <button
                      type="button"
                      aria-label={`Đổi ảnh cho cảnh ${idx + 1}`}
                      onClick={() => onOpenAssetPicker(idx)}
                      className="group relative flex aspect-[3/4] w-24 flex-col items-center justify-center overflow-hidden rounded-md border border-slate-200 cursor-pointer md:w-full"
                    >
                      <div
                        className={`flex h-full w-full items-center justify-center ${toneStyle.bg}`}
                      >
                        <ToneIcon
                          className={`h-9 w-9 ${toneStyle.fg}`}
                          strokeWidth={1.5}
                        />
                      </div>
                      <span className="absolute inset-x-0 bottom-0 bg-slate-900/75 py-1 text-center text-caption text-white">
                        Đổi ảnh
                      </span>
                    </button>

                    {selectedAsset ? (
                      <span className="truncate text-caption text-slate-500">
                        {selectedAsset.fileName}
                      </span>
                    ) : null}
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col gap-3">
                    <Textarea
                      label="Lời đọc thuyết minh"
                      required
                      rows={3}
                      maxLength={400}
                      placeholder="Nhập lời thoại người đọc cho cảnh này..."
                      value={scene.narration}
                      error={sceneErrors[idx]}
                      onChange={(event) =>
                        onSceneChange(idx, { narration: event.target.value })
                      }
                    />

                    <Input
                      label="Chữ hiển thị trên màn hình (tùy chọn)"
                      maxLength={120}
                      placeholder="Ví dụ: Giảm 20% + Freeship hôm nay"
                      value={scene.onScreenText ?? ""}
                      onChange={(event) =>
                        onSceneChange(idx, {
                          onScreenText: event.target.value,
                        })
                      }
                    />
                  </div>
                </div>
              </Card>
            );
          })}

          <div>
            <Button
              type="button"
              variant="outline"
              size="md"
              disabled={scenes.length >= 12}
              icon={<Plus className="h-4 w-4" />}
              onClick={onAddScene}
              className="w-full md:w-auto"
            >
              Thêm cảnh ({scenes.length}/12)
            </Button>
          </div>
        </div>

        {/* Cột phải: Tóm tắt & Hành động */}
        <div className="flex flex-col gap-4">
          <Card className="sticky top-20 flex flex-col gap-4 p-4 md:p-5">
            <h3 className="text-h3 text-slate-900">Tóm tắt video</h3>

            <dl className="divide-y divide-slate-200 text-body">
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-slate-600">Sản phẩm</dt>
                <dd className="max-w-44 truncate text-label text-slate-900">
                  <Link
                    href={`/products/${product.id}`}
                    className="hover:text-primary-600"
                  >
                    {product.name}
                  </Link>
                </dd>
              </div>

              <div className="flex items-center justify-between py-2.5">
                <dt className="text-slate-600">Định dạng</dt>
                <dd className="text-label text-slate-900">Dọc 9:16 (MP4)</dd>
              </div>

              <div className="flex items-center justify-between py-2.5">
                <dt className="text-slate-600">Số cảnh</dt>
                <dd className="text-label text-slate-900">
                  {scenes.length} cảnh
                </dd>
              </div>

              <div className="flex items-center justify-between py-2.5">
                <dt className="text-slate-600">Thời lượng dự kiến</dt>
                <dd className="text-label text-slate-900">
                  ~{estimatedSec} giây
                </dd>
              </div>

              <div className="flex items-center justify-between pt-2.5">
                <dt className="text-slate-600">Gắn nhãn AI</dt>
                <dd className="text-label text-slate-900">Tự động bật</dd>
              </div>
            </dl>

            <div className="flex flex-col gap-2.5 pt-2">
              <Button
                type="button"
                variant="primary"
                size="lg"
                fullWidth
                loading={queuingRender}
                icon={<Film className="h-4 w-4" />}
                onClick={onRequestRender}
              >
                {project.renderCount > 0 ? "Dựng lại video" : "Dựng video"}
              </Button>

              <Button
                type="button"
                variant="outline"
                size="md"
                fullWidth
                loading={savingDraft}
                icon={<Check className="h-4 w-4" />}
                onClick={onSaveDraft}
              >
                Lưu kịch bản
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
