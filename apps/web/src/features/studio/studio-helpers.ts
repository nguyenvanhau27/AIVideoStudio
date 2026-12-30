import {
  Flame,
  Image as ImageIcon,
  ShoppingBag,
  Thermometer,
} from "lucide-react";
import type { ProjectItem, ScriptSceneItem } from "@/lib/types";

export type VisualTone = "navy" | "cream" | "sage" | "amber" | "slate";

export const TONE_ORDER: VisualTone[] = [
  "navy",
  "cream",
  "sage",
  "amber",
  "slate",
];

export const TONE_STYLES: Record<
  VisualTone,
  { bg: string; fg: string; icon: typeof ShoppingBag }
> = {
  navy: { bg: "bg-info-bg", fg: "text-primary-800", icon: ShoppingBag },
  cream: { bg: "bg-warning-bg", fg: "text-warning-text", icon: ShoppingBag },
  sage: { bg: "bg-success-bg", fg: "text-success", icon: Thermometer },
  amber: { bg: "bg-danger-bg", fg: "text-warning-text", icon: Flame },
  slate: { bg: "bg-slate-100", fg: "text-slate-600", icon: ImageIcon },
};

export const LONG_SCENE_WORD_THRESHOLD = 35;

export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function estimateSceneSec(narration: string): number {
  return Math.max(3, Math.round(countWords(narration) / 2.6));
}

export function estimateDurationSec(scenes: ScriptSceneItem[]): number {
  const totalWords = scenes.reduce(
    (sum, scene) => sum + countWords(scene.narration),
    0,
  );
  return Math.max(8, Math.round(totalWords / 2.6));
}

export function mapStatusBadge(
  status: ProjectItem["status"],
): "draft" | "rendering" | "review" | "approved" | "failed" {
  if (status === "awaiting_review") return "review";
  if (status === "awaiting_script" || status === "draft") return "draft";
  return status;
}

export function findFlaggedTerms(scenes: ScriptSceneItem[]): string[] {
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
    const combined =
      `${scene.narration} ${scene.onScreenText ?? ""}`.toLowerCase();
    for (const kw of RISKY_KEYWORDS) {
      if (combined.includes(kw)) {
        found.add(kw);
      }
    }
  }
  return Array.from(found);
}
