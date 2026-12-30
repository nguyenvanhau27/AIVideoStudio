"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Film,
  Flame,
  Play,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Thermometer,
} from "lucide-react";
import {
  Alert,
  Button,
  Card,
  EmptyState,
  Input,
  LinkButton,
  Skeleton,
  StatusBadge,
  Tabs,
} from "@/components/ui";
import { useAppToasts } from "@/lib/app-toasts";
import { dataClient } from "@/lib/data-client";
import { formatDurationSec } from "@/lib/format";
import type { ProjectItem } from "@/lib/types";

export type ReviewInitialState = "default" | "loading" | "empty" | "error";

type VisualTone = "navy" | "cream" | "sage" | "amber";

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

function formatDateVi(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "28/12/2026";
  return date.toLocaleDateString("vi-VN");
}

function mapVideoBadgeStatus(
  status: ProjectItem["status"],
): "draft" | "rendering" | "review" | "approved" | "failed" {
  if (status === "awaiting_review") return "review";
  if (status === "awaiting_script" || status === "draft") return "draft";
  return status;
}

export function ReviewView({
  initialState = "default",
}: {
  initialState?: ReviewInitialState;
}) {
  const toasts = useAppToasts();

  const [viewState, setViewState] = useState<ReviewInitialState>(() =>
    initialState === "default" ? "loading" : initialState,
  );
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const loadProjects = useCallback(async () => {
    if (initialState === "loading") {
      setViewState("loading");
      return;
    }

    setViewState("loading");
    try {
      const loaded = await dataClient.listProjects();
      const filtered = loaded.filter(
        (item) =>
          item.status === "awaiting_review" ||
          item.status === "approved" ||
          item.status === "rendering" ||
          item.status === "failed",
      );

      if (initialState === "empty" || filtered.length === 0) {
        setProjects([]);
        setViewState("empty");
        return;
      }

      setProjects(filtered);
      setViewState("default");
    } catch {
      setViewState("error");
      toasts.networkError(() => {
        void loadProjects();
      });
    }
  }, [initialState, toasts]);

  useEffect(() => {
    if (initialState === "error") {
      setViewState("error");
      return;
    }
    if (initialState === "empty") {
      setProjects([]);
      setViewState("empty");
      return;
    }
    void loadProjects();
  }, [initialState, loadProjects]);

  const totalCount = projects.length;
  const reviewCount = projects.filter(
    (p) => p.status === "awaiting_review",
  ).length;
  const approvedCount = projects.filter((p) => p.status === "approved").length;
  const renderingCount = projects.filter(
    (p) => p.status === "rendering",
  ).length;

  const visibleProjects = projects.filter((item) => {
    const matchesTab =
      statusFilter === "all"
        ? true
        : statusFilter === "review"
          ? item.status === "awaiting_review"
          : statusFilter === "approved"
            ? item.status === "approved"
            : item.status === "rendering";

    const keyword = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !keyword || item.productName.toLowerCase().includes(keyword);

    return matchesTab && matchesSearch;
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-h1 text-slate-900">Duyệt video</h2>
          <p className="mt-1 text-body text-slate-600">
            Danh sách các video quảng cáo đã tạo theo từng sản phẩm.
          </p>
        </div>

        <LinkButton
          href="/studio"
          variant="primary"
          size="md"
          icon={<Plus className="h-4 w-4" />}
          className="w-full md:w-auto"
        >
          Tạo video mới
        </LinkButton>
      </div>

      {viewState === "loading" ? (
        <div className="flex flex-col gap-4" aria-busy="true">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <Skeleton className="h-10 w-full md:w-72" />
            <Skeleton className="h-10 w-full md:w-80" />
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
            {[1, 2, 3, 4].map((n) => (
              <Card key={n} className="flex flex-col gap-3 p-4">
                <Skeleton className="aspect-video w-full rounded-md" />
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-4 w-28" />
              </Card>
            ))}
          </div>
        </div>
      ) : null}

      {viewState === "error" ? (
        <div className="mx-auto mt-4 w-full max-w-md md:mt-8">
          <Card className="flex flex-col gap-4 p-6">
            <Alert tone="danger" title="Không tải được danh sách video" />
            <Button
              type="button"
              variant="outline"
              size="md"
              fullWidth
              onClick={() => {
                void loadProjects();
              }}
            >
              Thử lại
            </Button>
          </Card>
        </div>
      ) : null}

      {viewState === "empty" ? (
        <div className="mx-auto mt-4 w-full max-w-md md:mt-8">
          <EmptyState
            icon={<Film className="h-6 w-6" />}
            title="Chưa có video nào"
            text="Chọn một sản phẩm để AI viết kịch bản và dựng video quảng cáo đầu tiên."
            action={
              <LinkButton
                href="/studio"
                variant="primary"
                size="md"
                icon={<Sparkles className="h-4 w-4" />}
              >
                Tạo video mới
              </LinkButton>
            }
          />
        </div>
      ) : null}

      {viewState === "default" ? (
        <>
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="w-full md:max-w-xs">
              <Input
                aria-label="Tìm kiếm theo tên sản phẩm"
                placeholder="Tìm tên sản phẩm..."
                leftIcon={<Search className="h-4 w-4" />}
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />
            </div>

            <Tabs
              value={statusFilter}
              onChange={setStatusFilter}
              tabs={[
                { value: "all", label: `Tất cả (${totalCount})` },
                { value: "review", label: `Chờ duyệt (${reviewCount})` },
                { value: "approved", label: `Đã duyệt (${approvedCount})` },
                { value: "rendering", label: `Đang dựng (${renderingCount})` },
              ]}
            />
          </div>

          {visibleProjects.length === 0 ? (
            <Card className="flex flex-col items-center gap-3 p-8 text-center">
              <p className="text-label text-slate-900">
                Không tìm thấy video phù hợp
              </p>
              <p className="text-body text-slate-600">
                Thử đổi từ khóa tìm kiếm hoặc chọn bộ lọc trạng thái khác.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchQuery("");
                  setStatusFilter("all");
                }}
              >
                Xóa bộ lọc
              </Button>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
              {visibleProjects.map((item, idx) => {
                const tone = TONE_ORDER[idx % TONE_ORDER.length] ?? "navy";
                const style = TONE_STYLES[tone];
                const Icon = style.icon;
                const href =
                  item.status === "rendering" || item.status === "failed"
                    ? `/studio/${item.id}?state=${item.status === "rendering" ? "rendering" : "failed"}`
                    : `/review/${item.id}`;

                return (
                  <Link key={item.id} href={href} className="block">
                    <Card
                      interactive
                      className="flex h-full flex-col justify-between gap-3 p-4"
                    >
                      <div className="flex flex-col gap-3">
                        <div
                          className={`relative flex aspect-video w-full items-center justify-center rounded-md ${style.bg}`}
                        >
                          <Icon
                            className={`h-12 w-12 ${style.fg}`}
                            strokeWidth={1.5}
                            aria-hidden="true"
                          />
                          <span
                            className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded bg-slate-900/80 px-2 py-0.5 text-caption text-white"
                            aria-hidden="true"
                          >
                            <Play className="h-3 w-3 fill-current" />
                            <span>
                              {formatDurationSec(item.job?.durationSec ?? 20)}
                            </span>
                          </span>
                        </div>

                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-label text-slate-900">
                            {item.productName}
                          </h3>
                          <StatusBadge
                            status={mapVideoBadgeStatus(item.status)}
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between border-t border-slate-200 pt-2.5 text-caption text-slate-500">
                        <span>Lần dựng #{Math.max(1, item.renderCount)}</span>
                        <span>{formatDateVi(item.updatedAt)}</span>
                      </div>
                    </Card>
                  </Link>
                );
              })}
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}
