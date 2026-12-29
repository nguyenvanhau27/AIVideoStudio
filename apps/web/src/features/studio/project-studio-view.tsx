"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  CheckCircle2,
  CircleX,
  Clock,
  FileText,
  Film,
  Flame,
  Image as ImageIcon,
  Play,
  Plus,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Thermometer,
  Trash2,
} from "lucide-react";
import { ScriptSchema, toFieldErrors } from "@avs/domain";
import {
  Alert,
  Badge,
  Breadcrumb,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  LinkButton,
  Modal,
  Progress,
  Skeleton,
  Spinner,
  StatusBadge,
  Textarea,
} from "@/components/ui";
import { useAppToasts } from "@/lib/app-toasts";
import { cn } from "@/lib/cn";
import { dataClient } from "@/lib/data-client";
import {
  MOCK_ASSETS,
  MOCK_PRODUCTS,
  MOCK_PROJECTS,
  buildMockScripts,
} from "@/lib/mock";
import type {
  AssetItem,
  ProductItem,
  ProjectItem,
  ScriptOptionItem,
  ScriptSceneItem,
} from "@/lib/types";

export type ProjectStudioInitialState =
  | "default"
  | "selected"
  | "edit"
  | "warning-scene"
  | "generating"
  | "loading"
  | "empty"
  | "error"
  | "queued"
  | "rendering"
  | "done"
  | "failed"
  | "d04"
  | "d05"
  | "d06"
  | "d13"
  | "d16";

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

const OPTION_SUBTITLES = [
  "Nhấn vào vấn đề thường gặp và giải pháp từ sản phẩm.",
  "Góc nhìn chia sẻ trải nghiệm thực tế, dễ tạo thiện cảm.",
  "Đi thẳng vào ưu đãi hôm nay và kêu gọi đặt đơn nhanh.",
];

const RENDER_PIPELINE_STEPS = [
  { id: "queue", label: "Chuẩn bị dữ liệu & hàng đợi", minProgress: 0 },
  { id: "tts", label: "Tạo giọng đọc tiếng Việt", minProgress: 25 },
  { id: "compose", label: "Ghép ảnh, phụ đề & nhạc nền 9:16", minProgress: 55 },
  { id: "export", label: "Xuất tệp video MP4 hoàn chỉnh", minProgress: 85 },
];

const LONG_SCENE_WORD_THRESHOLD = 35;

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function estimateSceneSec(narration: string): number {
  return Math.max(3, Math.round(countWords(narration) / 2.6));
}

function estimateDurationSec(scenes: ScriptSceneItem[]): number {
  const totalWords = scenes.reduce(
    (sum, scene) => sum + countWords(scene.narration),
    0,
  );
  return Math.max(8, Math.round(totalWords / 2.6));
}

function mapStatusBadge(
  status: ProjectItem["status"],
): "draft" | "rendering" | "review" | "approved" | "failed" {
  if (status === "awaiting_review") return "review";
  if (status === "awaiting_script" || status === "draft") return "draft";
  return status;
}

function findFlaggedTerms(scenes: ScriptSceneItem[]): string[] {
  const RISKY_KEYWORDS = [
    "cam kết 100%",
    "cam kết khỏi",
    "chữa dứt điểm",
    "điều trị",
    "trị dứt điểm",
    "tốt nhất thị trường",
    "số 1 việt nam",
    "vĩnh viễn",
  ];
  const found = new Set<string>();
  for (const scene of scenes) {
    const combined = `${scene.narration} ${scene.onScreenText ?? ""}`.toLowerCase();
    for (const kw of RISKY_KEYWORDS) {
      if (combined.includes(kw)) {
        found.add(kw);
      }
    }
  }
  return Array.from(found);
}

export function ProjectStudioView({
  projectId,
  initialState = "default",
}: {
  projectId: string;
  initialState?: ProjectStudioInitialState;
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

  // Mode: "choose" (S10) | "edit" (S11) | "render" (S12)
  const [studioMode, setStudioMode] = useState<"choose" | "edit" | "render">(
    () => {
      if (
        initialState === "queued" ||
        initialState === "rendering" ||
        initialState === "done" ||
        initialState === "failed" ||
        initialState === "d06"
      ) {
        return "render";
      }
      if (
        initialState === "edit" ||
        initialState === "warning-scene" ||
        initialState === "d05" ||
        initialState === "d13" ||
        initialState === "d16"
      ) {
        return "edit";
      }
      return "choose";
    },
  );

  const [project, setProject] = useState<ProjectItem>(() => {
    const existing = MOCK_PROJECTS.find((item) => item.id === projectId);
    const base: ProjectItem = existing ?? {
      id: projectId,
      workspaceId: "ws-hoamai-01",
      productId: MOCK_PRODUCTS[0]?.id ?? "prod-01",
      productName:
        MOCK_PRODUCTS[0]?.name ?? "Bình giữ nhiệt inox 316 Hoa Mai 750ml",
      status: "awaiting_script",
      renderCount: 0,
      aiLabeled: true,
      createdAt: "2026-12-29T09:00:00.000Z",
      updatedAt: "2026-12-29T09:00:00.000Z",
    };

    if (initialState === "queued") {
      return {
        ...base,
        status: "rendering",
        renderCount: Math.max(1, base.renderCount),
        job: { id: "vid-job-queued", state: "waiting", progress: 0 },
      };
    }
    if (initialState === "rendering" || initialState === "d06") {
      return {
        ...base,
        status: "rendering",
        renderCount: Math.max(1, base.renderCount),
        job: { id: "vid-job-running", state: "active", progress: 55 },
      };
    }
    if (initialState === "done") {
      return {
        ...base,
        status: "awaiting_review",
        renderCount: Math.max(1, base.renderCount),
        job: {
          id: "vid-job-done",
          state: "completed",
          progress: 100,
          videoUrl: "/sample-ad-9x16.mp4",
          durationSec: 22,
        },
      };
    }
    if (initialState === "failed") {
      return {
        ...base,
        status: "failed",
        renderCount: Math.max(1, base.renderCount),
        job: {
          id: "vid-job-failed",
          state: "failed",
          progress: 40,
          failedReason:
            "Không thể tạo giọng đọc tiếng Việt lúc này. Vui lòng thử dựng lại.",
        },
      };
    }
    return base;
  });

  const [product, setProduct] = useState<ProductItem>(
    () =>
      MOCK_PRODUCTS.find((p) => p.id === project.productId) ??
      MOCK_PRODUCTS[0]!,
  );

  const [assets, setAssets] = useState<AssetItem[]>(() =>
    MOCK_ASSETS.filter((a) => a.productId === project.productId),
  );

  const [scriptOptions, setScriptOptions] = useState<ScriptOptionItem[]>(() => {
    if (initialState === "empty") return [];
    const baseProduct =
      MOCK_PRODUCTS.find((p) => p.id === project.productId) ??
      MOCK_PRODUCTS[0]!;
    return buildMockScripts(baseProduct);
  });

  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(
    () => {
      if (
        initialState === "selected" ||
        initialState === "edit" ||
        initialState === "warning-scene" ||
        initialState === "queued" ||
        initialState === "rendering" ||
        initialState === "done" ||
        initialState === "failed" ||
        initialState === "d05" ||
        initialState === "d06" ||
        initialState === "d13" ||
        initialState === "d16"
      ) {
        return project.selectedScript?.id ?? "scr-opt-1";
      }
      return null;
    },
  );

  const [title, setTitle] = useState<string>(
    () =>
      project.selectedScript?.title ??
      buildMockScripts(product)[0]?.title ??
      "Kịch bản quảng cáo 1",
  );

  const [scenes, setScenes] = useState<ScriptSceneItem[]>(() => {
    const baseScenes =
      project.selectedScript?.scenes ??
      buildMockScripts(product)[0]?.scenes ??
      [];
    if (initialState === "warning-scene" && baseScenes.length > 0) {
      return baseScenes.map((scene, idx) =>
        idx === 0
          ? {
              ...scene,
              narration:
                "Bạn đang tìm một mẫu sản phẩm vừa bền đẹp vừa tiện dụng mỗi ngày để mang đi làm, đi học, đi tập thể thao hay du lịch đường dài mà vẫn giữ nhiệt trọn vẹn suốt cả ngày dài không lo rò rỉ nước ra balo?",
            }
          : scene,
      );
    }
    return baseScenes;
  });

  const [isDirty, setIsDirty] = useState(false);
  const [titleError, setTitleError] = useState<string | undefined>();
  const [sceneErrors, setSceneErrors] = useState<Record<number, string>>({});

  // Dialogs & Async states
  const [regenerating, setRegenerating] = useState(
    initialState === "generating",
  );
  const [savingDraft, setSavingDraft] = useState(false);
  const [queuingRender, setQueuingRender] = useState(false);

  const [regenerateDialogOpen, setRegenerateDialogOpen] = useState(
    initialState === "d04",
  );
  const [deleteSceneIndex, setDeleteSceneIndex] = useState<number | null>(null);
  const [assetPickerSceneIndex, setAssetPickerSceneIndex] = useState<
    number | null
  >(initialState === "d16" ? 0 : null);
  const [renderConfirmOpen, setRenderConfirmOpen] = useState(
    initialState === "d05",
  );
  const [cancelRenderOpen, setCancelRenderOpen] = useState(
    initialState === "d06",
  );
  const [contentCheckOpen, setContentCheckOpen] = useState(
    initialState === "d13",
  );
  const [flaggedTerms, setFlaggedTerms] = useState<string[]>(() =>
    initialState === "d13" ? ["cam kết 100%", "tốt nhất thị trường"] : [],
  );
  const [leaveDialogOpen, setLeaveDialogOpen] = useState(false);

  const loadWorkspaceData = useCallback(async () => {
    setViewState("loading");
    try {
      const foundProject = await dataClient.getProject(projectId);
      const targetProject = foundProject ?? project;
      setProject(targetProject);

      const foundProduct = await dataClient.getProduct(targetProject.productId);
      const targetProduct = foundProduct ?? product;
      setProduct(targetProduct);

      const loadedAssets = await dataClient.listAssets(targetProduct.id);
      const fallbackAssets = MOCK_ASSETS.filter(
        (a) => a.productId === targetProduct.id,
      );
      setAssets(loadedAssets.length > 0 ? loadedAssets : fallbackAssets);

      const options = buildMockScripts(targetProduct);
      setScriptOptions(options);
      const initialOpt = targetProject.selectedScript ?? options[0];
      if (initialOpt) {
        setSelectedOptionId(initialOpt.id);
        setTitle(initialOpt.title);
        setScenes(structuredClone(initialOpt.scenes));
      }
      setViewState("default");
    } catch {
      setViewState("error");
      toasts.networkError(() => {
        void loadWorkspaceData();
      });
    }
  }, [projectId, project, product, toasts]);

  useEffect(() => {
    if (
      initialState === "loading" ||
      initialState === "empty" ||
      initialState === "error" ||
      initialState === "generating" ||
      initialState === "warning-scene" ||
      initialState === "queued" ||
      initialState === "rendering" ||
      initialState === "done" ||
      initialState === "failed" ||
      initialState === "d06"
    ) {
      return;
    }

    let active = true;
    void (async () => {
      const foundProject = await dataClient.getProject(projectId);
      if (!active) return;

      const resolvedProject = foundProject ?? project;
      if (
        foundProject &&
        (initialState === "default" || initialState === "selected")
      ) {
        setProject(foundProject);
      }

      const foundProduct = await dataClient.getProduct(
        resolvedProject.productId,
      );
      if (!active) return;

      const resolvedProduct = foundProduct ?? product;
      setProduct(resolvedProduct);

      const loadedAssets = await dataClient.listAssets(resolvedProduct.id);
      if (!active) return;
      const fallbackAssets = MOCK_ASSETS.filter(
        (a) => a.productId === resolvedProduct.id,
      );
      setAssets(loadedAssets.length > 0 ? loadedAssets : fallbackAssets);

      const options = buildMockScripts(resolvedProduct);
      setScriptOptions(options);

      if (resolvedProject.selectedScript) {
        setTitle(resolvedProject.selectedScript.title);
        setScenes(structuredClone(resolvedProject.selectedScript.scenes));
      } else if (options[0]) {
        setTitle(options[0].title);
        setScenes(structuredClone(options[0].scenes));
      }
    })();

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, initialState]);

  // Simulate S12 render progression (Queued -> Running -> Done + Toast T05)
  useEffect(() => {
    if (project.status !== "rendering") return;
    if (initialState === "queued" || initialState === "d06") return;

    const timer = setInterval(() => {
      const currentPct = project.job?.progress ?? 0;
      const nextPct = Math.min(100, currentPct + 15);

      if (nextPct >= 100) {
        setProject((prev) => ({
          ...prev,
          status: "awaiting_review",
          job: {
            id: prev.job?.id ?? `vid-job-${Date.now()}`,
            state: "completed",
            progress: 100,
            videoUrl: "/sample-ad-9x16.mp4",
            durationSec: estimateDurationSec(scenes),
          },
        }));

        toasts.renderCompleted(product.name, () => {
          router.push(`/review?projectId=${project.id}`);
        });
        return;
      }

      setProject((prev) => ({
        ...prev,
        job: {
          id: prev.job?.id ?? `vid-job-${Date.now()}`,
          state: "active",
          progress: nextPct,
        },
      }));
    }, 1800);

    return () => clearInterval(timer);
  }, [
    project.id,
    project.status,
    project.job?.progress,
    initialState,
    product.name,
    router,
    scenes,
    toasts,
  ]);
  function handleSelectOptionCard(option: ScriptOptionItem) {
    setSelectedOptionId(option.id);
    setTitle(option.title);
    setScenes(structuredClone(option.scenes));
    setTitleError(undefined);
    setSceneErrors({});
    setIsDirty(false);
  }

  function handleProceedToEdit() {
    const chosen =
      scriptOptions.find((opt) => opt.id === selectedOptionId) ??
      scriptOptions[0];
    if (!chosen) return;
    setSelectedOptionId(chosen.id);
    setTitle(chosen.title);
    setScenes(structuredClone(chosen.scenes));
    setStudioMode("edit");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleConfirmRegenerate() {
    setRegenerateDialogOpen(false);
    setRegenerating(true);
    try {
      const freshOptions = await dataClient.generateScripts(product.id);
      const updatedOptions = freshOptions.map((opt, idx) => ({
        ...opt,
        id: `scr-opt-${idx + 1}-${Date.now()}`,
      }));
      setScriptOptions(updatedOptions);
      setSelectedOptionId(null);
      if (updatedOptions[0]) {
        setTitle(updatedOptions[0].title);
        setScenes(structuredClone(updatedOptions[0].scenes));
      }
      setTitleError(undefined);
      setSceneErrors({});
      setIsDirty(false);
      setViewState("default");
      toasts.scriptReady();
    } catch {
      setViewState("error");
      toasts.networkError(() => {
        void handleConfirmRegenerate();
      });
    } finally {
      setRegenerating(false);
    }
  }

  function handleSceneChange(
    index: number,
    patch: Partial<
      Pick<ScriptSceneItem, "narration" | "onScreenText" | "assetId">
    >,
  ) {
    setIsDirty(true);
    setScenes((prev) =>
      prev.map((scene, idx) => (idx === index ? { ...scene, ...patch } : scene)),
    );
    if (patch.narration !== undefined && sceneErrors[index]) {
      setSceneErrors((prev) => {
        const next = { ...prev };
        delete next[index];
        return next;
      });
    }
  }

  function handleMoveScene(fromIndex: number, toIndex: number) {
    if (toIndex < 0 || toIndex >= scenes.length || fromIndex === toIndex) {
      return;
    }
    setIsDirty(true);
    setScenes((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      if (moved) {
        next.splice(toIndex, 0, moved);
      }
      return next.map((scene, idx) => ({ ...scene, index: idx }));
    });
    setSceneErrors({});
  }

  function handleAddScene() {
    if (scenes.length >= 12) return;
    setIsDirty(true);
    const defaultAsset = assets[scenes.length % Math.max(1, assets.length)];
    const newScene: ScriptSceneItem = {
      id: `sc-${Date.now()}`,
      index: scenes.length,
      narration: "",
      onScreenText: "",
      assetId: defaultAsset?.id,
    };
    setScenes((prev) => [...prev, newScene]);
  }

  function handleConfirmDeleteScene() {
    if (deleteSceneIndex === null) return;
    const targetIdx = deleteSceneIndex;
    setDeleteSceneIndex(null);
    setIsDirty(true);
    setScenes((prev) =>
      prev
        .filter((_, idx) => idx !== targetIdx)
        .map((scene, idx) => ({ ...scene, index: idx })),
    );
    setSceneErrors({});
  }

  function validateScript(): boolean {
    const payload = {
      title,
      scenes: scenes.map((scene, idx) => ({
        index: idx,
        narration: scene.narration,
        onScreenText: scene.onScreenText?.trim()
          ? scene.onScreenText
          : undefined,
      })),
    };

    const result = ScriptSchema.safeParse(payload);
    if (!result.success) {
      const flat = toFieldErrors(result.error);
      setTitleError(flat.title);

      const nextSceneErrors: Record<number, string> = {};
      for (const issue of result.error.issues) {
        if (issue.path[0] === "scenes" && typeof issue.path[1] === "number") {
          const idx = issue.path[1];
          if (!nextSceneErrors[idx]) {
            nextSceneErrors[idx] = issue.message;
          }
        }
      }
      setSceneErrors(nextSceneErrors);
      return false;
    }

    setTitleError(undefined);
    setSceneErrors({});
    return true;
  }

  async function handleSaveDraft() {
    if (savingDraft) return;
    if (!validateScript()) return;

    const currentId = selectedOptionId ?? scriptOptions[0]?.id ?? "scr-opt-1";
    setSavingDraft(true);
    await new Promise((resolve) => setTimeout(resolve, 350));

    const updatedScript: ScriptOptionItem = {
      id: currentId,
      title: title.trim(),
      scenes: scenes.map((scene, idx) => ({
        ...scene,
        index: idx,
        narration: scene.narration.trim(),
        onScreenText: scene.onScreenText?.trim() || undefined,
      })),
    };

    setScriptOptions((prev) =>
      prev.map((opt) => (opt.id === currentId ? updatedScript : opt)),
    );
    setProject((prev) => ({
      ...prev,
      selectedScript: updatedScript,
      updatedAt: new Date().toISOString(),
    }));
    setSavingDraft(false);
    setIsDirty(false);
    toasts.saved("Đã lưu kịch bản.");
  }

  function handleRequestRender() {
    if (queuingRender) return;
    if (!validateScript()) return;

    const risky = findFlaggedTerms(scenes);
    if (risky.length > 0) {
      setFlaggedTerms(risky);
      setContentCheckOpen(true);
      return;
    }

    setRenderConfirmOpen(true);
  }

  async function executeStartRender() {
    setContentCheckOpen(false);
    setRenderConfirmOpen(false);
    if (queuingRender) return;

    const currentId = selectedOptionId ?? scriptOptions[0]?.id ?? "scr-opt-1";
    const cleanScript: ScriptOptionItem = {
      id: currentId,
      title: title.trim(),
      scenes: scenes.map((scene, idx) => ({
        ...scene,
        index: idx,
        narration: scene.narration.trim(),
        onScreenText: scene.onScreenText?.trim() || undefined,
      })),
    };

    setQueuingRender(true);
    setIsDirty(false);
    try {
      const updated = await dataClient.startRender(project.id, cleanScript);
      setProject(updated);
      setStudioMode("render");
      toasts.renderQueued(() => {
        setStudioMode("render");
      });
    } catch {
      setProject((prev) => ({
        ...prev,
        status: "rendering",
        renderCount: prev.renderCount + 1,
        selectedScript: cleanScript,
        job: { id: `vid-job-${Date.now()}`, state: "active", progress: 15 },
      }));
      setStudioMode("render");
      toasts.renderQueued(() => {
        setStudioMode("render");
      });
    } finally {
      setQueuingRender(false);
    }
  }

  function handleConfirmCancelRender() {
    setCancelRenderOpen(false);
    setProject((prev) => ({
      ...prev,
      status: "awaiting_script",
      job: undefined,
    }));
    setStudioMode("edit");
  }

  function handleBackToChoose() {
    if (isDirty) {
      setLeaveDialogOpen(true);
      return;
    }
    setStudioMode("choose");
  }

  /* ---------- LOADING STATE ---------- */
  if (viewState === "loading") {
    return (
      <div
        className="mx-auto flex w-full max-w-5xl flex-col gap-6"
        aria-busy="true"
      >
        <Skeleton className="h-5 w-48" />
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <Skeleton className="h-8 w-72" />
          <Skeleton className="h-10 w-36" />
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
          {[1, 2, 3].map((n) => (
            <Card key={n} className="flex flex-col gap-4 p-5">
              <Skeleton className="h-6 w-28" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-24 w-full rounded-md" />
              <Skeleton className="h-10 w-full rounded-md" />
            </Card>
          ))}
        </div>
      </div>
    );
  }

  /* ---------- ERROR STATE (S10 Error) ---------- */
  if (viewState === "error") {
    return (
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
        <div className="flex flex-col gap-2">
          <Breadcrumb
            items={[
              { label: "Tạo video", href: "/studio" },
              { label: product.name },
            ]}
          />
          <h2 className="text-h1 text-slate-900">Chọn kịch bản</h2>
        </div>

        <div className="mx-auto mt-4 w-full max-w-md md:mt-8">
          <Card className="flex flex-col gap-4 p-6">
            <Alert
              tone="danger"
              title="Không tạo được kịch bản"
              action={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    void handleConfirmRegenerate();
                  }}
                >
                  Thử lại
                </Button>
              }
            />
            <p className="text-body text-slate-600">
              Hệ thống AI tạm thời gián đoạn. Vui lòng thử tạo lại kịch bản sau
              vài giây.
            </p>
          </Card>
        </div>
      </div>
    );
  }

  /* ---------- EMPTY STATE ---------- */
  if (viewState === "empty" || scriptOptions.length === 0) {
    return (
      <div className="mx-auto mt-6 w-full max-w-md md:mt-12">
        <EmptyState
          icon={<FileText className="h-6 w-6" />}
          title="Chưa có kịch bản nào"
          text="Nhấn để AI phân tích ảnh và thông tin sản phẩm, tạo ngay 3 phương án kịch bản tiếng Việt."
          action={
            <Button
              type="button"
              variant="primary"
              size="md"
              loading={regenerating}
              icon={<Sparkles className="h-4 w-4" />}
              onClick={() => {
                void handleConfirmRegenerate();
              }}
            >
              Tạo 3 phương án kịch bản
            </Button>
          }
        />
      </div>
    );
  }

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
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      {/* =====================================================================
          CHẾ ĐỘ 1: S10 CHỌN KỊCH BẢN (3 PHƯƠNG ÁN)
         ===================================================================== */}
      {studioMode === "choose" ? (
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
                  AI viết 3 phương án từ thông tin sản phẩm. Chọn một phương án
                  để chỉnh sửa và dựng video.
                </p>
              </div>

              <Button
                type="button"
                variant="outline"
                size="md"
                disabled={regenerating}
                icon={<RefreshCw className="h-4 w-4" />}
                onClick={() => setRegenerateDialogOpen(true)}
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
                        icon={
                          isSelected ? <Check className="h-4 w-4" /> : undefined
                        }
                        onClick={() => handleSelectOptionCard(option)}
                      >
                        {isSelected ? "Đã chọn phương án này" : "Chọn phương án này"}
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
                  onClick={handleProceedToEdit}
                  className="w-full md:w-auto"
                >
                  Tiếp tục sửa kịch bản
                </Button>
              </div>
            </>
          )}
        </>
      ) : null}

      {/* =====================================================================
          CHẾ ĐỘ 2: S11 SỬA KỊCH BẢN
         ===================================================================== */}
      {studioMode === "edit" ? (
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
                  Chỉnh lời thoại, chữ trên màn hình và thứ tự cảnh trước khi
                  dựng video 9:16.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {project.renderCount > 0 ? (
                  <Button
                    type="button"
                    variant="secondary"
                    size="md"
                    icon={<Film className="h-4 w-4" />}
                    onClick={() => setStudioMode("render")}
                  >
                    Xem tiến trình dựng
                  </Button>
                ) : null}

                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  icon={<ArrowLeft className="h-4 w-4" />}
                  onClick={handleBackToChoose}
                >
                  Đổi phương án khác
                </Button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="flex flex-col gap-4 lg:col-span-2">
              <Card className="p-4 md:p-5">
                <Input
                  label="Tiêu đề kịch bản"
                  required
                  maxLength={120}
                  value={title}
                  error={titleError}
                  onChange={(event) => {
                    setTitle(event.target.value);
                    setIsDirty(true);
                    if (titleError) setTitleError(undefined);
                  }}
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
                          onClick={() => handleMoveScene(idx, idx - 1)}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-35 cursor-pointer md:h-8 md:w-8"
                        >
                          <ArrowUp className="h-4 w-4" aria-hidden="true" />
                        </button>

                        <button
                          type="button"
                          disabled={idx === scenes.length - 1}
                          aria-label={`Chuyển cảnh ${idx + 1} xuống dưới`}
                          onClick={() => handleMoveScene(idx, idx + 1)}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-35 cursor-pointer md:h-8 md:w-8"
                        >
                          <ArrowDown className="h-4 w-4" aria-hidden="true" />
                        </button>

                        <button
                          type="button"
                          disabled={scenes.length <= 1}
                          aria-label={`Xóa cảnh ${idx + 1}`}
                          onClick={() => setDeleteSceneIndex(idx)}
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
                          onClick={() => setAssetPickerSceneIndex(idx)}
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
                            handleSceneChange(idx, {
                              narration: event.target.value,
                            })
                          }
                        />

                        <Input
                          label="Chữ hiển thị trên màn hình (tùy chọn)"
                          maxLength={120}
                          placeholder="Ví dụ: Giảm 20% + Freeship hôm nay"
                          value={scene.onScreenText ?? ""}
                          onChange={(event) =>
                            handleSceneChange(idx, {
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
                  onClick={handleAddScene}
                  className="w-full md:w-auto"
                >
                  + Thêm cảnh ({scenes.length}/12)
                </Button>
              </div>
            </div>

            {/* Right Column: Summary & Actions */}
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
                    <dd className="text-label text-slate-900">
                      Dọc 9:16 (MP4)
                    </dd>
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
                    onClick={handleRequestRender}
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
                    onClick={() => {
                      void handleSaveDraft();
                    }}
                  >
                    Lưu kịch bản
                  </Button>
                </div>
              </Card>
            </div>
          </div>
        </>
      ) : null}

      {/* =====================================================================
          CHẾ ĐỘ 3: S12 TIẾN TRÌNH DỰNG VIDEO (QUEUED / RUNNING / DONE / FAILED)
         ===================================================================== */}
      {studioMode === "render" ? (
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
                  Lần dựng #{Math.max(1, project.renderCount)} · Định dạng dọc
                  9:16 (~{estimatedSec} giây)
                </p>
              </div>

              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={() => setStudioMode("edit")}
                className="w-full md:w-auto"
              >
                Quay lại kịch bản
              </Button>
            </div>
          </div>

          {/* S12 QUEUED / RUNNING CARD */}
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

                <span className="text-h2 text-primary-600">
                  {currentProgress}%
                </span>
              </div>

              <Progress value={currentProgress} />

              {/* 4 Pipeline Steps */}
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
                                : "bg-white text-slate-500 border border-slate-200",
                          )}
                        >
                          {completed ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            idx + 1
                          )}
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
                Bạn có thể rời khỏi trang này. Chúng tôi sẽ gửi thông báo ngay
                khi video dựng xong.
              </p>

              <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-4 md:flex-row md:items-center md:justify-between">
                <Button
                  type="button"
                  variant="ghost"
                  size="md"
                  onClick={() => setCancelRenderOpen(true)}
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

          {/* S12 DONE CARD */}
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
                Xem lại video dọc 9:16, kiểm tra lời đọc và tải về để đăng
                lên TikTok, Reels hoặc Shorts.
              </p>

              <div className="mt-6 flex w-full flex-col gap-3 md:flex-row md:justify-center">
                <LinkButton
                  href={`/review?projectId=${project.id}`}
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
                  onClick={() => setStudioMode("edit")}
                  className="w-full md:w-auto"
                >
                  Quay lại kịch bản
                </Button>
              </div>
            </Card>
          ) : null}

          {/* S12 FAILED CARD */}
          {isFailed ? (
            <Card className="mx-auto flex w-full max-w-lg flex-col items-center p-6 text-center md:p-8">
              <span
                className="flex h-12 w-12 items-center justify-center rounded-full bg-danger-bg text-danger"
                aria-hidden="true"
              >
                <CircleX className="h-6 w-6" />
              </span>

              <h3 className="mt-4 text-h2 text-slate-900">
                Không thể dựng video
              </h3>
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
                  onClick={() => {
                    void executeStartRender();
                  }}
                  className="w-full md:w-auto"
                >
                  Dựng lại
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  onClick={() => setStudioMode("edit")}
                  className="w-full md:w-auto"
                >
                  Quay lại sửa kịch bản
                </Button>
              </div>
            </Card>
          ) : null}
        </div>
      ) : null}

      {/* D04: Confirm Regenerate Scripts Dialog */}
      <ConfirmDialog
        open={regenerateDialogOpen}
        onClose={() => setRegenerateDialogOpen(false)}
        onConfirm={() => {
          void handleConfirmRegenerate();
        }}
        title="Viết lại kịch bản?"
        description="Ba phương án kịch bản hiện tại sẽ bị thay thế bằng ba phương án mới."
        confirmLabel="Tạo lại"
        tone="primary"
      />

      {/* D05: Bắt đầu dựng video? */}
      <ConfirmDialog
        open={renderConfirmOpen}
        onClose={() => setRenderConfirmOpen(false)}
        onConfirm={() => {
          void executeStartRender();
        }}
        title="Bắt đầu dựng video?"
        description="Hệ thống sẽ tạo giọng đọc tiếng Việt và ghép thành video dọc 9:16 từ kịch bản này. Quá trình mất khoảng 1–2 phút."
        confirmLabel="Bắt đầu dựng"
        tone="primary"
      />

      {/* D06: Hủy dựng video? */}
      <ConfirmDialog
        open={cancelRenderOpen}
        onClose={() => setCancelRenderOpen(false)}
        onConfirm={handleConfirmCancelRender}
        title="Hủy dựng video?"
        description="Tiến trình hiện tại sẽ dừng lại. Bạn có thể bấm Dựng video lại bất cứ lúc nào."
        confirmLabel="Hủy dựng"
        tone="danger"
      />

      {/* D13: Nội dung cần kiểm tra */}
      <Modal
        open={contentCheckOpen}
        onClose={() => setContentCheckOpen(false)}
        title="Nội dung cần kiểm tra"
        size="sm"
        footer={
          <div className="flex w-full flex-col-reverse gap-2 md:flex-row md:justify-end">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => setContentCheckOpen(false)}
            >
              Quay lại sửa
            </Button>
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={() => {
                void executeStartRender();
              }}
            >
              Vẫn tiếp tục dựng
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-3">
          <div className="flex items-start gap-3">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-warning-bg text-warning"
              aria-hidden="true"
            >
              <AlertTriangle className="h-5 w-5" />
            </span>
            <p className="text-body text-slate-600">
              Kịch bản có chứa từ ngữ khẳng định tuyệt đối dễ bị hạn chế hiển
              thị trên TikTok, Reels hoặc Shorts:
            </p>
          </div>

          {flaggedTerms.length > 0 ? (
            <div className="flex flex-wrap gap-2 rounded-lg bg-warning-bg p-3">
              {flaggedTerms.map((term) => (
                <Badge key={term} tone="warning">
                  “{term}”
                </Badge>
              ))}
            </div>
          ) : null}
        </div>
      </Modal>

      {/* D16: Chọn ảnh cho cảnh */}
      <Modal
        open={assetPickerSceneIndex !== null}
        onClose={() => setAssetPickerSceneIndex(null)}
        title={
          assetPickerSceneIndex !== null
            ? `Chọn ảnh cho Cảnh ${assetPickerSceneIndex + 1}`
            : "Chọn ảnh cho cảnh"
        }
        size="md"
        footer={
          <Button
            type="button"
            variant="ghost"
            size="md"
            onClick={() => setAssetPickerSceneIndex(null)}
          >
            Đóng
          </Button>
        }
      >
        {assets.length === 0 ? (
          <p className="text-body text-slate-600">
            Sản phẩm chưa có ảnh nào. Hãy vào trang chi tiết sản phẩm để tải
            ảnh lên.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
            {assets.map((asset, idx) => {
              const currentScene =
                assetPickerSceneIndex !== null
                  ? scenes[assetPickerSceneIndex]
                  : undefined;
              const isCurrent = currentScene?.assetId === asset.id;
              const tone = TONE_ORDER[idx % TONE_ORDER.length] ?? "navy";
              const style = TONE_STYLES[tone];
              const Icon = style.icon;

              return (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => {
                    if (assetPickerSceneIndex !== null) {
                      handleSceneChange(assetPickerSceneIndex, {
                        assetId: asset.id,
                      });
                    }
                    setAssetPickerSceneIndex(null);
                  }}
                  className={cn(
                    "relative flex flex-col overflow-hidden rounded-lg border text-left transition-all cursor-pointer",
                    isCurrent
                      ? "border-primary-600 ring-2 ring-primary-600/20"
                      : "border-slate-200 hover:border-slate-300",
                  )}
                >
                  {isCurrent ? (
                    <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-primary-600 text-white">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  ) : null}

                  <div
                    className={`flex aspect-square w-full items-center justify-center ${style.bg}`}
                  >
                    <Icon
                      className={`h-10 w-10 ${style.fg}`}
                      strokeWidth={1.5}
                    />
                  </div>
                  <div className="bg-white p-2.5">
                    <p className="truncate text-caption text-slate-900">
                      {asset.fileName}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </Modal>

      {/* D03: Rời trang? */}
      <ConfirmDialog
        open={leaveDialogOpen}
        onClose={() => setLeaveDialogOpen(false)}
        onConfirm={() => {
          setLeaveDialogOpen(false);
          setIsDirty(false);
          setStudioMode("choose");
        }}
        title="Rời trang này?"
        description="Thay đổi kịch bản chưa lưu sẽ bị mất."
        confirmLabel="Rời trang"
        tone="danger"
      />

      {/* Confirm Delete Scene Dialog */}
      <ConfirmDialog
        open={deleteSceneIndex !== null}
        onClose={() => setDeleteSceneIndex(null)}
        onConfirm={handleConfirmDeleteScene}
        title={
          deleteSceneIndex !== null
            ? `Xóa Cảnh ${deleteSceneIndex + 1}?`
            : "Xóa cảnh này?"
        }
        description="Lời đọc và chữ hiển thị của cảnh này sẽ bị xóa khỏi kịch bản."
        confirmLabel="Xóa cảnh"
        tone="danger"
      />
    </div>
  );
}
