"use client";

import { ArrowLeft, Check, RefreshCw } from "lucide-react";
import {
  Badge,
  Breadcrumb,
  Button,
  Card,
  LinkButton,
  Skeleton,
  Spinner,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import type { ProductItem, ScriptOptionItem } from "@/lib/types";
import { estimateDurationSec } from "./studio-helpers";

const OPTION_SUBTITLES = [
  "Nhấn vào vấn đề thường gặp và giải pháp từ sản phẩm.",
  "Góc nhìn chia sẻ trải nghiệm thực tế, dễ tạo thiện cảm.",
  "Đi thẳng vào ưu đãi hôm nay và kêu gọi đặt đơn nhanh.",
];

export function ScriptChooser({
  product,
  scriptOptions,
  selectedOptionId,
  regenerating,
  onSelectOption,
  onProceedToEdit,
  onOpenRegenerateDialog,
}: {
  product: ProductItem;
  scriptOptions: ScriptOptionItem[];
  selectedOptionId: string | null;
  regenerating: boolean;
  onSelectOption: (option: ScriptOptionItem) => void;
  onProceedToEdit: () => void;
  onOpenRegenerateDialog: () => void;
}) {
  return (
    <>
      <div className="flex flex-col gap-3">
        <Breadcrumb
          items={[
            { label: "Tạo video", href: "/studio" },
            { label: product.name },
          ]}
        />

        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-h1 text-slate-900">Chọn kịch bản</h2>
            <p className="mt-1 text-body text-slate-600">
              AI viết 3 phương án từ thông tin sản phẩm. Chọn một phương án để
              chỉnh sửa và dựng video.
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="md"
            disabled={regenerating}
            icon={<RefreshCw className="h-4 w-4" />}
            onClick={onOpenRegenerateDialog}
            className="w-full md:w-auto"
          >
            {regenerating ? "Đang viết..." : "Tạo lại"}
          </Button>
        </div>
      </div>

      {regenerating ? (
        <section
          aria-busy="true"
          aria-label="Đang viết kịch bản"
          className="flex flex-col gap-4"
        >
          <div className="flex items-center justify-center gap-2 rounded-lg border border-primary-600/20 bg-primary-50/60 px-4 py-3 text-label text-primary-600">
            <Spinner />
            <span>Đang viết kịch bản...</span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
            {[1, 2, 3].map((n) => (
              <Card key={n} className="flex flex-col gap-4 p-5">
                <div className="flex items-center justify-between">
                  <Skeleton className="h-5 w-24" />
                  <Skeleton className="h-5 w-16" />
                </div>
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-16 w-full rounded-md" />
                <Skeleton className="h-16 w-full rounded-md" />
                <Skeleton className="h-10 w-full rounded-md" />
              </Card>
            ))}
          </div>
        </section>
      ) : (
        <>
          <section
            aria-label="3 phương án kịch bản"
            className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6"
          >
            {scriptOptions.map((option, idx) => {
              const isSelected = option.id === selectedOptionId;
              const duration = estimateDurationSec(option.scenes);

              return (
                <Card
                  key={option.id}
                  className={cn(
                    "flex flex-col justify-between gap-4 p-5 transition-all",
                    isSelected
                      ? "border-primary-600 ring-2 ring-primary-600/20"
                      : "hover:border-slate-300",
                  )}
                >
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-h3 text-slate-900">
                          Phương án {idx + 1}
                        </span>
                        {idx === 0 ? (
                          <Badge tone="info">Khuyên dùng</Badge>
                        ) : null}
                      </div>
                      <span className="text-caption text-slate-500">
                        ~{duration}s · {option.scenes.length} cảnh
                      </span>
                    </div>

                    <p className="text-caption text-slate-600">
                      {OPTION_SUBTITLES[idx] ?? option.title}
                    </p>

                    <ol className="flex flex-col gap-2.5 border-t border-slate-200 pt-3">
                      {option.scenes.map((scene, sceneIdx) => (
                        <li
                          key={scene.id}
                          className="rounded-md bg-slate-50 p-2.5 text-body"
                        >
                          <div className="flex items-center justify-between text-caption text-slate-500">
                            <span className="text-label text-slate-900">
                              Cảnh {sceneIdx + 1}
                            </span>
                            {scene.onScreenText ? (
                              <span className="truncate pl-2 text-primary-600">
                                “{scene.onScreenText}”
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-1 line-clamp-3 text-body text-slate-600">
                            {scene.narration}
                          </p>
                        </li>
                      ))}
                    </ol>
                  </div>

                  <Button
                    type="button"
                    variant={isSelected ? "secondary" : "outline"}
                    size="md"
                    fullWidth
                    icon={isSelected ? <Check className="h-4 w-4" /> : undefined}
                    onClick={() => onSelectOption(option)}
                  >
                    {isSelected
                      ? "Đã chọn phương án này"
                      : "Chọn phương án này"}
                  </Button>
                </Card>
              );
            })}
          </section>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-4 md:flex-row md:items-center md:justify-between">
            <LinkButton
              href="/studio"
              variant="ghost"
              size="md"
              icon={<ArrowLeft className="h-4 w-4" />}
              className="w-full md:w-auto"
            >
              Quay lại
            </LinkButton>

            <Button
              type="button"
              variant="primary"
              size="md"
              disabled={!selectedOptionId}
              onClick={onProceedToEdit}
              className="w-full md:w-auto"
            >
              Tiếp tục sửa kịch bản
            </Button>
          </div>
        </>
      )}
    </>
  );
}
