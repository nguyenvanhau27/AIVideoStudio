"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  FileText,
  Film,
  Sparkles,
} from "lucide-react";
import { ScriptSchema, toFieldErrors } from "@avs/domain";
import {
  Alert,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  LinkButton,
  Modal,
  Skeleton,
} from "@/components/ui";
import { useAppToasts } from "@/lib/app-toasts";
import { cn } from "@/lib/cn";
import { dataClient } from "@/lib/data-client";
import type {
  AssetItem,
  ProductItem,
  ProjectItem,
  ScriptOptionItem,
  ScriptSceneItem,
} from "@/lib/types";
import { RenderProgress } from "./render-progress";
import { ScriptChooser } from "./script-chooser";
import { ScriptEditor } from "./script-editor";
import {
  TONE_ORDER,
  TONE_STYLES,
  estimateDurationSec,
  findFlaggedTerms,
} from "./studio-helpers";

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
    "default" | "loading" | "not-found" | "empty" | "error"
  >(() => (initialState === "error" ? "error" : "loading"));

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

  const [project, setProject] = useState<ProjectItem | null>(null);
  const [product, setProduct] = useState<ProductItem | null>(null);
  const [assets, setAssets] = useState<AssetItem[]>([]);
  const [scriptOptions, setScriptOptions] = useState<ScriptOptionItem[]>([]);

  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [title, setTitle] = useState<string>("");
  const [scenes, setScenes] = useState<ScriptSceneItem[]>([]);

  const [isDirty, setIsDirty] = useState(false);
  const [titleError, setTitleError] = useState<string | undefined>();
  const [sceneErrors, setSceneErrors] = useState<Record<number, string>>({});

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
    if (initialState === "loading") {
      setViewState("loading");
      return;
    }

    setViewState("loading");
    try {
      const foundProject = await dataClient.getProject(projectId);
      if (!foundProject) {
        setProject(null);
        setViewState("not-found");
        return;
      }

      const [foundProduct, loadedAssets, generatedOptions] = await Promise.all([
        dataClient.getProduct(foundProject.productId),
        dataClient.listAssets(foundProject.productId),
        dataClient.generateScripts(foundProject.productId),
      ]);

      if (!foundProduct) {
        setProduct(null);
        setViewState("not-found");
        return;
      }

      let effectiveProject = foundProject;
      if (initialState === "queued") {
        effectiveProject = {
          ...foundProject,
          status: "rendering",
          renderCount: Math.max(1, foundProject.renderCount),
          job: { id: "vid-job-queued", state: "waiting", progress: 0 },
        };
      } else if (initialState === "rendering" || initialState === "d06") {
        effectiveProject = {
          ...foundProject,
          status: "rendering",
          renderCount: Math.max(1, foundProject.renderCount),
          job: { id: "vid-job-running", state: "active", progress: 55 },
        };
      } else if (initialState === "done") {
        effectiveProject = {
          ...foundProject,
          status: "awaiting_review",
          renderCount: Math.max(1, foundProject.renderCount),
          job: {
            id: "vid-job-done",
            state: "completed",
            progress: 100,
            videoUrl: "/sample-ad-9x16.mp4",
            durationSec: 22,
          },
        };
      } else if (initialState === "failed") {
        effectiveProject = {
          ...foundProject,
          status: "failed",
          renderCount: Math.max(1, foundProject.renderCount),
          job: {
            id: "vid-job-failed",
            state: "failed",
            progress: 40,
            failedReason:
              "Không thể tạo giọng đọc tiếng Việt lúc này. Vui lòng thử dựng lại.",
          },
        };
      }

      setProject(effectiveProject);
      setProduct(foundProduct);
      setAssets(loadedAssets);

      if (initialState === "empty") {
        setScriptOptions([]);
        setViewState("empty");
        return;
      }

      const mergedOptions = effectiveProject.selectedScript
        ? generatedOptions.map((opt) =>
            opt.id === effectiveProject.selectedScript?.id
              ? effectiveProject.selectedScript
              : opt,
          )
        : generatedOptions;

      setScriptOptions(mergedOptions);

      const initialSelected =
        effectiveProject.selectedScript ?? mergedOptions[0];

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
        initialState === "d16" ||
        Boolean(effectiveProject.selectedScript)
      ) {
        setSelectedOptionId(initialSelected?.id ?? null);
      } else {
        setSelectedOptionId(null);
      }

      if (initialSelected) {
        setTitle(initialSelected.title);
        const baseScenes = structuredClone(initialSelected.scenes);
        if (initialState === "warning-scene" && baseScenes.length > 0) {
          baseScenes[0] = {
            ...baseScenes[0]!,
            narration:
              "Bạn đang tìm một mẫu sản phẩm vừa bền đẹp vừa tiện dụng mỗi ngày để mang đi làm, đi học, đi tập thể thao hay du lịch đường dài mà vẫn giữ nhiệt trọn vẹn suốt cả ngày dài không lo rò rỉ nước ra balo?",
          };
        }
        setScenes(baseScenes);
      }

      if (initialState === "default") {
        if (effectiveProject.status === "rendering") {
          setStudioMode("render");
        } else if (effectiveProject.selectedScript) {
          setStudioMode("edit");
        }
      }

      setViewState("default");
    } catch {
      setViewState("error");
      toasts.networkError(() => {
        void loadWorkspaceData();
      });
    }
  }, [projectId, initialState, toasts]);

  useEffect(() => {
    if (initialState === "error") {
      setViewState("error");
      return;
    }
    void loadWorkspaceData();
  }, [initialState, loadWorkspaceData]);

  // Mô phỏng tiến trình dựng video & ghi thật qua dataClient.completeRender
  useEffect(() => {
    if (!project || project.status !== "rendering") return;
    if (initialState === "queued" || initialState === "d06") return;

    const timer = setInterval(() => {
      const currentPct = project.job?.progress ?? 0;
      const nextPct = Math.min(100, currentPct + 20);

      if (nextPct >= 100) {
        const finalDuration = estimateDurationSec(scenes);
        void dataClient
          .completeRender(project.id, finalDuration)
          .then((completed) => {
            setProject(completed);
            toasts.renderCompleted(completed.productName, () => {
              router.push(`/review/${completed.id}`);
            });
          });
        return;
      }

      setProject((prev) =>
        prev
          ? {
              ...prev,
              job: {
                id: prev.job?.id ?? `vid-job-${Date.now()}`,
                state: "active",
                progress: nextPct,
              },
            }
          : null,
      );
    }, 1500);

    return () => clearInterval(timer);
  }, [project, initialState, router, scenes, toasts]);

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
    if (!product) return;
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
    if (!project || savingDraft) return;
    if (!validateScript()) return;

    const currentId = selectedOptionId ?? scriptOptions[0]?.id ?? "scr-opt-1";
    setSavingDraft(true);

    try {
      const updatedProject = await dataClient.saveProjectScript(project.id, {
        id: currentId,
        title,
        scenes,
      });

      if (updatedProject.selectedScript) {
        setScriptOptions((prev) =>
          prev.map((opt) =>
            opt.id === currentId ? updatedProject.selectedScript! : opt,
          ),
        );
      }
      setProject(updatedProject);
      setIsDirty(false);
      toasts.saved("Đã lưu kịch bản.");
    } catch {
      toasts.networkError(() => {
        void handleSaveDraft();
      });
    } finally {
      setSavingDraft(false);
    }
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
    if (!project || queuingRender) return;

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
      toasts.networkError(() => {
        void executeStartRender();
      });
    } finally {
      setQueuingRender(false);
    }
  }

  async function handleConfirmCancelRender() {
    setCancelRenderOpen(false);
    if (!project) return;
    try {
      const updated = await dataClient.cancelRender(project.id);
      setProject(updated);
    } catch {
      // Bỏ qua lỗi giả lập
    }
    setStudioMode("edit");
  }

  function handleBackToChoose() {
    if (isDirty) {
      setLeaveDialogOpen(true);
      return;
    }
    setStudioMode("choose");
  }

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

  if (viewState === "error") {
    return (
      <div className="mx-auto mt-6 w-full max-w-md md:mt-12">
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
                  void loadWorkspaceData();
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
    );
  }

  if (viewState === "not-found" || !project || !product) {
    return (
      <div className="mx-auto mt-6 w-full max-w-md md:mt-12">
        <EmptyState
          icon={<Film className="h-6 w-6" />}
          title="Không tìm thấy dự án"
          text="Dự án video này không tồn tại hoặc đã bị xóa."
          action={
            <LinkButton href="/studio" variant="primary" size="md">
              Tạo dự án mới
            </LinkButton>
          }
        />
      </div>
    );
  }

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

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      {studioMode === "choose" ? (
        <ScriptChooser
          product={product}
          scriptOptions={scriptOptions}
          selectedOptionId={selectedOptionId}
          regenerating={regenerating}
          onSelectOption={handleSelectOptionCard}
          onProceedToEdit={handleProceedToEdit}
          onOpenRegenerateDialog={() => setRegenerateDialogOpen(true)}
        />
      ) : null}

      {studioMode === "edit" ? (
        <ScriptEditor
          project={project}
          product={product}
          assets={assets}
          title={title}
          scenes={scenes}
          titleError={titleError}
          sceneErrors={sceneErrors}
          savingDraft={savingDraft}
          queuingRender={queuingRender}
          onTitleChange={(value) => {
            setTitle(value);
            setIsDirty(true);
            if (titleError) setTitleError(undefined);
          }}
          onSceneChange={handleSceneChange}
          onMoveScene={handleMoveScene}
          onAddScene={handleAddScene}
          onRequestDeleteScene={(idx) => setDeleteSceneIndex(idx)}
          onOpenAssetPicker={(idx) => setAssetPickerSceneIndex(idx)}
          onSaveDraft={() => {
            void handleSaveDraft();
          }}
          onRequestRender={handleRequestRender}
          onSwitchToRender={() => setStudioMode("render")}
          onBackToChoose={handleBackToChoose}
        />
      ) : null}

      {studioMode === "render" ? (
        <RenderProgress
          project={project}
          product={product}
          scenes={scenes}
          onBackToEdit={() => setStudioMode("edit")}
          onOpenCancelDialog={() => setCancelRenderOpen(true)}
          onRetryRender={() => {
            void executeStartRender();
          }}
        />
      ) : null}

      {/* Các hộp thoại xác nhận & chọn ảnh */}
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

      <ConfirmDialog
        open={cancelRenderOpen}
        onClose={() => setCancelRenderOpen(false)}
        onConfirm={() => {
          void handleConfirmCancelRender();
        }}
        title="Hủy dựng video?"
        description="Tiến trình hiện tại sẽ dừng lại. Bạn có thể bấm Dựng video lại bất cứ lúc nào."
        confirmLabel="Hủy dựng"
        tone="danger"
      />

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
