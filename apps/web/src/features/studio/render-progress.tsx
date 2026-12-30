"use client";

import {
  Check,
  CheckCircle2,
  CircleX,
  Play,
  RefreshCw,
} from "lucide-react";
import {
  Breadcrumb,
  Button,
  Card,
  LinkButton,
  Progress,
  Spinner,
  StatusBadge,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import type { ProductItem, ProjectItem, ScriptSceneItem } from "@/lib/types";
import { estimateDurationSec, mapStatusBadge } from "./studio-helpers";

const RENDER_PIPELINE_STEPS = [
  { id: "queue", label: "Chuẩn bị dữ liệu & hàng đợi", minProgress: 0 },
  { id: "tts", label: "Tạo giọng đọc tiếng Việt", minProgress: 25 },
  { id: "compose", label: "Ghép ảnh, phụ đề & nhạc nền 9:16", minProgress: 55 },
  { id: "export", label: "Xuất tệp video MP4 hoàn chỉnh", minProgress: 85 },
];

export function RenderProgress({
  project,
  product,
  scenes,
  onBackToEdit,
  onOpenCancelDialog,
  onRetryRender,
}: {
  project: ProjectItem;
  product: ProductItem;
  scenes: ScriptSceneItem[];
  onBackToEdit: () => void;
  onOpenCancelDialog: () => void;
  onRetryRender: () => void;
}) {
  const estimatedSec = estimateDurationSec(scenes);
  const currentProgress = project.job?.progress ?? 0;

  const isQueued =
    project.status === "rendering" &&
    (project.job?.state === "waiting" || currentProgress === 0);
  const isRunning =
    project.status === "rendering" &&
    project.job?.state !== "waiting" &&
    currentProgress > 0;
  const isDone =
    project.status === "awaiting_review" || project.status === "approved";
  const isFailed = project.status === "failed";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Breadcrumb
          items={[
            { label: "Tạo video", href: "/studio" },
            { label: product.name },
            { label: "Tiến trình dựng" },
          ]}
        />

        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-h1 text-slate-900">{product.name}</h2>
              <StatusBadge status={mapStatusBadge(project.status)} />
            </div>
            <p className="mt-1 text-body text-slate-600">
              Lần dựng #{Math.max(1, project.renderCount)} · Định dạng dọc 9:16
              (~{estimatedSec} giây)
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={onBackToEdit}
            className="w-full md:w-auto"
          >
            Quay lại kịch bản
          </Button>
        </div>
      </div>

      {isQueued || isRunning ? (
        <Card className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-6 md:p-8">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-600">
                <Spinner />
              </span>
              <div>
                <h3 className="text-h2 text-slate-900">
                  {isQueued
                    ? "Đang chờ trong hàng đợi..."
                    : "Đang dựng video của bạn..."}
                </h3>
                <p className="mt-0.5 text-body text-slate-600">
                  {isQueued
                    ? "Hệ thống sẽ tự động bắt đầu ngay khi có lượt xử lý."
                    : "Ước tính hoàn thành trong khoảng 1–2 phút."}
                </p>
              </div>
            </div>

            <span className="text-h2 text-primary-600">{currentProgress}%</span>
          </div>

          <Progress value={currentProgress} />

          <ol className="flex flex-col gap-3 rounded-lg bg-slate-50 p-4">
            {RENDER_PIPELINE_STEPS.map((stepItem, idx) => {
              const nextStep = RENDER_PIPELINE_STEPS[idx + 1];
              const completed =
                !isQueued &&
                (nextStep
                  ? currentProgress >= nextStep.minProgress
                  : currentProgress >= 100);
              const active =
                !isQueued &&
                !completed &&
                currentProgress >= stepItem.minProgress;

              return (
                <li
                  key={stepItem.id}
                  className="flex items-center justify-between gap-3 text-body"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-caption",
                        completed
                          ? "bg-success-bg text-success"
                          : active
                            ? "bg-primary-600 text-white"
                            : "border border-slate-200 bg-white text-slate-500",
                      )}
                    >
                      {completed ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                    </span>
                    <span
                      className={
                        completed || active
                          ? "text-label text-slate-900"
                          : "text-slate-500"
                      }
                    >
                      {stepItem.label}
                    </span>
                  </div>

                  <span className="text-caption text-slate-500">
                    {completed
                      ? "Xong"
                      : active
                        ? "Đang xử lý"
                        : "Đang chờ"}
                  </span>
                </li>
              );
            })}
          </ol>

          <p className="text-caption text-slate-500">
            Bạn có thể rời khỏi trang này. Chúng tôi sẽ gửi thông báo ngay khi
            video dựng xong.
          </p>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-4 md:flex-row md:items-center md:justify-between">
            <Button
              type="button"
              variant="ghost"
              size="md"
              onClick={onOpenCancelDialog}
              className="w-full text-danger hover:bg-danger-bg md:w-auto"
            >
              Hủy dựng
            </Button>

            <LinkButton
              href="/dashboard"
              variant="outline"
              size="md"
              className="w-full md:w-auto"
            >
              Về trang tổng quan
            </LinkButton>
          </div>
        </Card>
      ) : null}

      {isDone ? (
        <Card className="mx-auto flex w-full max-w-lg flex-col items-center p-6 text-center md:p-8">
          <span
            className="flex h-12 w-12 items-center justify-center rounded-full bg-success-bg text-success"
            aria-hidden="true"
          >
            <CheckCircle2 className="h-6 w-6" />
          </span>

          <h3 className="mt-4 text-h2 text-slate-900">
            Video của bạn đã dựng xong
          </h3>
          <p className="mt-1 text-body text-slate-600">
            Xem lại video dọc 9:16, kiểm tra lời đọc và tải về để đăng lên
            TikTok, Reels hoặc Shorts.
          </p>

          <div className="mt-6 flex w-full flex-col gap-3 md:flex-row md:justify-center">
            <LinkButton
              href={`/review/${project.id}`}
              variant="primary"
              size="md"
              icon={<Play className="h-4 w-4" />}
              className="w-full md:w-auto"
            >
              Xem và duyệt video
            </LinkButton>

            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={onBackToEdit}
              className="w-full md:w-auto"
            >
              Quay lại kịch bản
            </Button>
          </div>
        </Card>
      ) : null}

      {isFailed ? (
        <Card className="mx-auto flex w-full max-w-lg flex-col items-center p-6 text-center md:p-8">
          <span
            className="flex h-12 w-12 items-center justify-center rounded-full bg-danger-bg text-danger"
            aria-hidden="true"
          >
            <CircleX className="h-6 w-6" />
          </span>

          <h3 className="mt-4 text-h2 text-slate-900">Không thể dựng video</h3>
          <p className="mt-1 text-body text-slate-600">
            {project.job?.failedReason ??
              "Đã xảy ra sự cố trong quá trình tạo giọng đọc hoặc ghép video. Kịch bản của bạn vẫn được giữ nguyên."}
          </p>

          <div className="mt-6 flex w-full flex-col gap-3 md:flex-row md:justify-center">
            <Button
              type="button"
              variant="primary"
              size="md"
              icon={<RefreshCw className="h-4 w-4" />}
              onClick={onRetryRender}
              className="w-full md:w-auto"
            >
              Dựng lại
            </Button>

            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={onBackToEdit}
              className="w-full md:w-auto"
            >
              Quay lại sửa kịch bản
            </Button>
          </div>
        </Card>
      ) : null}
    </div>
  );
}
