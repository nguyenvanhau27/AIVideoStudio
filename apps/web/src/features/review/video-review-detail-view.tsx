"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Film,
  Flame,
  Info,
  Pause,
  Play,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Thermometer,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  Alert,
  Badge,
  Breadcrumb,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  LinkButton,
  Modal,
  Skeleton,
  StatusBadge,
} from "@/components/ui";
import { useAppToasts } from "@/lib/app-toasts";
import { dataClient } from "@/lib/data-client";
import { formatDurationSec } from "@/lib/format";
import { MOCK_PRODUCTS, MOCK_PROJECTS, buildMockScripts } from "@/lib/mock";
import type { ProjectItem } from "@/lib/types";

export type VideoReviewDetailInitialState =
  | "default"
  | "approved"
  | "loading"
  | "empty"
  | "error"
  | "d07"
  | "d08"
  | "d17";

type VisualTone = "navy" | "cream" | "sage" | "amber";

const TONE_STYLES: Record<
  VisualTone,
  { bg: string; fg: string; icon: typeof ShoppingBag }
> = {
  navy: { bg: "bg-info-bg", fg: "text-primary-800", icon: ShoppingBag },
  cream: { bg: "bg-warning-bg", fg: "text-warning-text", icon: ShoppingBag },
  sage: { bg: "bg-success-bg", fg: "text-success", icon: Thermometer },
  amber: { bg: "bg-danger-bg", fg: "text-warning-text", icon: Flame },
};

function createFallbackProject(
  projectId: string,
  initialState: VideoReviewDetailInitialState,
): ProjectItem {
  const existing = MOCK_PROJECTS.find((item) => item.id === projectId);
  const baseProd = MOCK_PRODUCTS[0]!;
  const base: ProjectItem = existing ?? {
    id: projectId,
    workspaceId: "ws-hoamai-01",
    productId: baseProd.id,
    productName: "Áo thun cotton nam form rộng",
    status: "awaiting_review",
    renderCount: 1,
    selectedScript: buildMockScripts(baseProd)[0],
    job: {
      id: `vid-job-${projectId}`,
      state: "completed",
      progress: 100,
      videoUrl: "/sample-ad-9x16.mp4",
      durationSec: 22,
    },
    captionSuggestion: {
      title: "Áo thun cotton nam form rộng 100% cotton thấm hút mồ hôi",
      description:
        "Chất liệu cotton 2 chiều dày dặn, giữ phom cực chuẩn sau nhiều lần giặt. Đủ size M–XXL, giảm ngay 15% cho đơn từ 2 áo hôm nay!",
      hashtags: ["#aothunnam", "#thoitrangnam", "#cotton100", "#adstudiovn"],
    },
    aiLabeled: true,
    createdAt: "2026-12-27T11:00:00.000Z",
    updatedAt: "2026-12-27T11:05:00.000Z",
  };

  if (initialState === "approved") {
    return { ...base, status: "approved" };
  }
  return base;
}

export function VideoReviewDetailView({
  projectId,
  initialState = "default",
}: {
  projectId: string;
  initialState?: VideoReviewDetailInitialState;
}) {
  const router = useRouter();
  const toasts = useAppToasts();

  const [viewState, setViewState] = useState<
    "default" | "loading" | "empty" | "error"
  >(() => {
    if (
      initialState === "loading" ||
      initialState === "empty" ||
      initialState === "error"
    ) {
      return initialState;
    }
    return "default";
  });

  const [project, setProject] = useState<ProjectItem>(() =>
    createFallbackProject(projectId, initialState),
  );

  // Player state
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [activeSceneIdx, setActiveSceneIdx] = useState(0);

  // Dialogs
  const [approveDialogOpen, setApproveDialogOpen] = useState(
    initialState === "d07",
  );
  const [rerenderDialogOpen, setRerenderDialogOpen] = useState(
    initialState === "d08",
  );
  const [manualGuideOpen, setManualGuideOpen] = useState(
    initialState === "d17",
  );
  const [approving, setApproving] = useState(false);

  const loadProjectDetail = useCallback(async () => {
    setViewState("loading");
    try {
      const found = await dataClient.getProject(projectId);
      if (found) {
        setProject(
          initialState === "approved" ? { ...found, status: "approved" } : found,
        );
      }
      setViewState("default");
    } catch {
      setViewState("error");
      toasts.networkError(() => {
        void loadProjectDetail();
      });
    }
  }, [projectId, initialState, toasts]);

  useEffect(() => {
    if (
      initialState === "loading" ||
      initialState === "empty" ||
      initialState === "error"
    ) {
      return;
    }
    let active = true;
    void dataClient.getProject(projectId).then((found) => {
      if (!active || !found) return;
      setProject(
        initialState === "approved" ? { ...found, status: "approved" } : found,
      );
    });
    return () => {
      active = false;
    };
  }, [projectId, initialState]);

  const sceneCount = project.selectedScript?.scenes.length ?? 3;

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      setActiveSceneIdx((prev) => (prev + 1) % Math.max(1, sceneCount));
    }, 2200);
    return () => clearInterval(timer);
  }, [isPlaying, sceneCount]);

  async function handleCopyText(text: string, label = "Đã sao chép") {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Bỏ qua nếu môi trường chặn quyền clipboard
    }
    toasts.copied(label);
  }

  async function handleConfirmApprove() {
    if (approving) return;
    setApproving(true);
    setApproveDialogOpen(false);
    try {
      await dataClient.approveProject(project.id);
    } catch {
      // Tiếp tục cập nhật trạng thái giao diện
    }
    setProject((prev) => ({
      ...prev,
      status: "approved",
      updatedAt: new Date().toISOString(),
    }));
    setApproving(false);
    toasts.videoApproved();
  }

  function handleConfirmRerender() {
    setRerenderDialogOpen(false);
    router.push(`/studio/${project.id}?state=edit`);
  }

  function handleDownloadVideo() {
    const slug = project.productName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const fileName = `${slug || "adstudio-video"}-9x16.mp4`;

    const blob = new Blob(
      [`AdStudio VN - Video quang cao 9:16 (${project.productName})`],
      { type: "video/mp4" },
    );
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = fileName;
    anchor.click();
    URL.revokeObjectURL(url);

    toasts.saved(`Đang tải tệp "${fileName}" về máy.`);
  }

  /* ---------- LOADING STATE ---------- */
  if (viewState === "loading") {
    return (
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6" aria-busy="true">
        <Skeleton className="h-5 w-48" />
        <div className="flex flex-col gap-2">
          <Skeleton className="h-8 w-72" />
          <Skeleton className="h-4 w-44" />
        </div>
        <Card className="p-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
            <div className="flex justify-center md:col-span-5">
              <Skeleton className="aspect-[9/16] w-64 rounded-xl" />
            </div>
            <div className="flex flex-col gap-4 md:col-span-7">
              <Skeleton className="h-12 w-full rounded-lg" />
              <Skeleton className="h-44 w-full rounded-lg" />
              <Skeleton className="h-12 w-full rounded-md" />
            </div>
          </div>
        </Card>
      </div>
    );
  }

  /* ---------- ERROR STATE ---------- */
  if (viewState === "error") {
    return (
      <div className="mx-auto mt-6 w-full max-w-md md:mt-12">
        <Card className="flex flex-col gap-4 p-6">
          <Alert tone="danger" title="Không tải được thông tin video" />
          <Button
            type="button"
            variant="outline"
            size="md"
            fullWidth
            onClick={() => {
              void loadProjectDetail();
            }}
          >
            Thử lại
          </Button>
        </Card>
      </div>
    );
  }

  /* ---------- EMPTY STATE ---------- */
  if (viewState === "empty") {
    return (
      <div className="mx-auto mt-6 w-full max-w-md md:mt-12">
        <EmptyState
          icon={<Film className="h-6 w-6" />}
          title="Không tìm thấy video này"
          text="Video có thể chưa hoàn tất quá trình dựng hoặc đã bị xóa."
          action={
            <LinkButton
              href="/review"
              variant="primary"
              size="md"
              icon={<Sparkles className="h-4 w-4" />}
            >
              Về danh sách video
            </LinkButton>
          }
        />
      </div>
    );
  }

  const isApproved = project.status === "approved";
  const currentScene =
    project.selectedScript?.scenes[activeSceneIdx] ??
    project.selectedScript?.scenes[0];

  const captionTitle =
    project.captionSuggestion?.title ??
    project.selectedScript?.title ??
    project.productName;
  const captionDescription =
    project.captionSuggestion?.description ??
    project.selectedScript?.scenes.map((s) => s.narration).join(" ") ??
    "";
  const captionHashtags = project.captionSuggestion?.hashtags ?? [
    "#adstudiovn",
    "#videobanhang",
  ];
  const fullPostText = `${captionTitle}\n\n${captionDescription}\n\n${captionHashtags.join(" ")}`;

  const previewStyle = TONE_STYLES.navy;
  const PreviewIcon = previewStyle.icon;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      {/* Breadcrumb & Title */}
      <div className="flex flex-col gap-2">
        <Breadcrumb
          items={[
            { label: "Chiến dịch", href: "/review" },
            { label: project.productName },
          ]}
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-h1 text-slate-900">{project.productName}</h2>
              <StatusBadge status={isApproved ? "approved" : "review"} />
            </div>
            <p className="mt-1 text-caption text-slate-500">
              Lần dựng #{Math.max(1, project.renderCount)} · Định dạng dọc 9:16
              (MP4 1080×1920)
            </p>
          </div>
        </div>
      </div>

      {/* Approved Banner */}
      {isApproved ? (
        <Alert
          tone="success"
          title="Video đã được duyệt và sẵn sàng tải về để đăng bài."
          action={
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setManualGuideOpen(true)}
            >
              Hướng dẫn đăng
            </Button>
          }
        />
      ) : null}

      {/* Main Review Card (S13) */}
      <Card className="p-4 md:p-6">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
          {/* 9:16 Vertical Video Preview */}
          <div className="flex flex-col items-center gap-3 md:col-span-5">
            <div className="relative flex aspect-[9/16] w-full max-w-64 flex-col justify-between overflow-hidden rounded-xl border-4 border-slate-900 bg-slate-900 shadow-lg">
              <div className="flex items-center justify-between bg-slate-900/80 px-3 py-2 text-caption text-white">
                <span className="rounded bg-white/15 px-1.5 py-0.5 text-caption">
                  Nội dung tạo bởi AI
                </span>
                <span>9:16</span>
              </div>

              <div
                className={`relative flex flex-1 flex-col items-center justify-center p-4 text-center ${previewStyle.bg}`}
              >
                <PreviewIcon
                  className={`h-20 w-20 ${previewStyle.fg}`}
                  strokeWidth={1.25}
                  aria-hidden="true"
                />

                {currentScene?.onScreenText ? (
                  <span className="mt-3 rounded-md bg-slate-900/85 px-3 py-1 text-label text-white">
                    {currentScene.onScreenText}
                  </span>
                ) : null}

                <button
                  type="button"
                  aria-label={
                    isPlaying ? "Tạm dừng xem thử" : "Phát xem thử video"
                  }
                  onClick={() => setIsPlaying((prev) => !prev)}
                  className="mt-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-slate-900 text-white shadow-md hover:bg-slate-800 cursor-pointer"
                >
                  {isPlaying ? (
                    <Pause className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                  )}
                </button>
              </div>

              <div className="bg-slate-900 p-3 text-white">
                <p className="line-clamp-2 text-caption text-slate-200">
                  {currentScene?.narration ?? project.productName}
                </p>

                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <div className="h-1 flex-1 overflow-hidden rounded-full bg-slate-600">
                    <div
                      className="h-full bg-primary-600 transition-all"
                      style={{
                        width: `${Math.round(
                          ((activeSceneIdx + 1) / Math.max(1, sceneCount)) *
                            100,
                        )}%`,
                      }}
                    />
                  </div>

                  <button
                    type="button"
                    aria-label={isMuted ? "Bật tiếng" : "Tắt tiếng"}
                    onClick={() => setIsMuted((prev) => !prev)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded text-slate-300 hover:text-white cursor-pointer"
                  >
                    {isMuted ? (
                      <VolumeX className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            <span className="text-caption text-slate-500">
              Cảnh {activeSceneIdx + 1}/{sceneCount} ·{" "}
              {formatDurationSec(project.job?.durationSec ?? 22)}
            </span>
          </div>

          {/* Right Column: AI Notice, Caption & Actions */}
          <div className="flex flex-col justify-between gap-5 md:col-span-7">
            <div className="flex flex-col gap-4">
              {/* Mandatory AI Label Notice */}
              <div className="flex items-start gap-2.5 rounded-lg bg-info-bg p-3 text-caption text-info-text">
                <Info
                  className="mt-0.5 h-4 w-4 shrink-0 text-info"
                  aria-hidden="true"
                />
                <span>
                  Video đã được gắn nhãn nội dung do AI hỗ trợ tạo để tuân thủ
                  quy định của TikTok, Reels và Shorts.
                </span>
              </div>

              {/* Suggested Caption & Hashtags */}
              <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-label text-slate-900">
                    Gợi ý nội dung đăng bài
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    icon={<Copy className="h-3.5 w-3.5" />}
                    onClick={() => {
                      void handleCopyText(fullPostText, "Đã sao chép");
                    }}
                  >
                    Sao chép tất cả
                  </Button>
                </div>

                {/* Title */}
                <div className="rounded-md border border-slate-200 bg-white p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-caption text-slate-500">
                      Tiêu đề gợi ý
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        void handleCopyText(captionTitle, "Đã sao chép");
                      }}
                      className="inline-flex items-center gap-1 text-caption text-primary-600 hover:text-primary-700 cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Sao chép</span>
                    </button>
                  </div>
                  <p className="mt-1 text-label text-slate-900">
                    {captionTitle}
                  </p>
                </div>

                {/* Description & Hashtags */}
                <div className="rounded-md border border-slate-200 bg-white p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-caption text-slate-500">
                      Mô tả & Hashtag
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        void handleCopyText(
                          `${captionDescription}\n${captionHashtags.join(" ")}`,
                          "Đã sao chép",
                        );
                      }}
                      className="inline-flex items-center gap-1 text-caption text-primary-600 hover:text-primary-700 cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Sao chép</span>
                    </button>
                  </div>
                  <p className="mt-1 text-body text-slate-600">
                    {captionDescription}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {captionHashtags.map((tag) => (
                      <Badge key={tag} tone="neutral">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col gap-2.5 border-t border-slate-200 pt-4">
              {isApproved ? (
                <>
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    fullWidth
                    icon={<Download className="h-4 w-4" />}
                    onClick={handleDownloadVideo}
                  >
                    Tải video về máy (MP4)
                  </Button>

                  <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="md"
                      fullWidth
                      icon={<ExternalLink className="h-4 w-4" />}
                      onClick={() => setManualGuideOpen(true)}
                    >
                      Hướng dẫn đăng thủ công
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="md"
                      fullWidth
                      icon={<RefreshCw className="h-4 w-4" />}
                      onClick={() => setRerenderDialogOpen(true)}
                    >
                      Dựng lại phiên bản khác
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    fullWidth
                    loading={approving}
                    icon={<CheckCircle2 className="h-4 w-4" />}
                    onClick={() => setApproveDialogOpen(true)}
                  >
                    Duyệt video này
                  </Button>

                  <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="md"
                      fullWidth
                      icon={<RefreshCw className="h-4 w-4" />}
                      onClick={() => setRerenderDialogOpen(true)}
                    >
                      Dựng lại video
                    </Button>

                    <LinkButton
                      href={`/studio/${project.id}?state=edit`}
                      variant="ghost"
                      size="md"
                      fullWidth
                    >
                      Sửa kịch bản
                    </LinkButton>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* Script Scenes Breakdown */}
      {project.selectedScript ? (
        <Card className="p-4 md:p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-h3 text-slate-900">
              Lời đọc chi tiết từng cảnh
            </h3>
            <Link
              href={`/studio/${project.id}?state=edit`}
              className="text-label text-primary-600 hover:text-primary-700"
            >
              Chỉnh sửa kịch bản
            </Link>
          </div>

          <ol className="mt-4 divide-y divide-slate-200">
            {project.selectedScript.scenes.map((scene, idx) => (
              <li
                key={scene.id}
                className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 md:flex-row md:items-baseline md:gap-4"
              >
                <span className="shrink-0 text-label text-primary-600">
                  Cảnh {idx + 1}
                </span>
                <p className="text-body text-slate-600">{scene.narration}</p>
              </li>
            ))}
          </ol>
        </Card>
      ) : null}

      {/* D07: Duyệt video này? */}
      <ConfirmDialog
        open={approveDialogOpen}
        onClose={() => setApproveDialogOpen(false)}
        onConfirm={() => {
          void handleConfirmApprove();
        }}
        title="Duyệt video này?"
        description="Sau khi duyệt, bạn có thể tải tệp video MP4 về máy và sao chép nội dung để đăng lên TikTok, Reels hoặc Shorts."
        confirmLabel="Xác nhận duyệt"
        tone="primary"
      />

      {/* D08: Dựng lại video */}
      <ConfirmDialog
        open={rerenderDialogOpen}
        onClose={() => setRerenderDialogOpen(false)}
        onConfirm={handleConfirmRerender}
        title="Dựng lại video?"
        description="Bạn sẽ quay lại phần chỉnh sửa kịch bản để điều chỉnh lời thoại hoặc ảnh trước khi dựng phiên bản mới. Video hiện tại vẫn được giữ lại."
        confirmLabel="Đi tới sửa kịch bản"
        tone="primary"
      />

      {/* D17: Hướng dẫn đăng thủ công */}
      <Modal
        open={manualGuideOpen}
        onClose={() => setManualGuideOpen(false)}
        title="Hướng dẫn đăng video thủ công"
        size="md"
        footer={
          <div className="flex w-full flex-col-reverse gap-2 md:flex-row md:justify-end">
            <Button
              type="button"
              variant="ghost"
              size="md"
              onClick={() => setManualGuideOpen(false)}
            >
              Đóng
            </Button>
            <Button
              type="button"
              variant="primary"
              size="md"
              icon={<Download className="h-4 w-4" />}
              onClick={handleDownloadVideo}
            >
              Tải video MP4
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-4">
          <ol className="flex flex-col gap-3">
            <li className="flex items-start gap-3 rounded-lg bg-slate-50 p-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-50 text-caption text-primary-600">
                1
              </span>
              <div className="text-body text-slate-600">
                <p className="text-label text-slate-900">
                  Tải tệp video dọc 9:16 (MP4) về điện thoại hoặc máy tính
                </p>
                <p className="mt-0.5 text-caption">
                  Video đã được tối ưu khung hình chuẩn cho TikTok, Facebook
                  Reels và YouTube Shorts.
                </p>
              </div>
            </li>

            <li className="flex items-start gap-3 rounded-lg bg-slate-50 p-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-50 text-caption text-primary-600">
                2
              </span>
              <div className="min-w-0 flex-1 text-body text-slate-600">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-label text-slate-900">
                    Sao chép tiêu đề, mô tả & hashtag bên dưới
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      void handleCopyText(fullPostText, "Đã sao chép");
                    }}
                    className="inline-flex items-center gap-1 text-label text-primary-600 hover:text-primary-700 cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Sao chép</span>
                  </button>
                </div>
                <p className="mt-1 rounded border border-slate-200 bg-white p-2.5 text-caption text-slate-600">
                  {fullPostText}
                </p>
              </div>
            </li>

            <li className="flex items-start gap-3 rounded-lg bg-slate-50 p-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-50 text-caption text-primary-600">
                3
              </span>
              <div className="text-body text-slate-600">
                <p className="text-label text-slate-900">
                  Mở ứng dụng TikTok, Facebook hoặc YouTube và đăng video
                </p>
                <p className="mt-0.5 text-caption">
                  Giữ nguyên nhãn nội dung AI khi đăng để tránh bị bóp tương tác.
                </p>
              </div>
            </li>
          </ol>

          <div className="flex items-center gap-2 text-caption text-slate-500">
            <Check className="h-4 w-4 text-success" aria-hidden="true" />
            <span>
              Tự động đăng bài trực tiếp lên các kênh sẽ được cập nhật ở phiên
              bản tiếp theo.
            </span>
          </div>
        </div>
      </Modal>
    </div>
  );
}
