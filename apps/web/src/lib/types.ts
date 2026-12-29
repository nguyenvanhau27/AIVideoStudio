export type ProjectStatus =
  | "draft"
  | "awaiting_script"
  | "rendering"
  | "awaiting_review"
  | "approved"
  | "failed";

export interface UserSession {
  id: string;
  email: string;
  displayName: string;
  workspaceId: string;
  workspaceName: string;
}

export interface ProductItem {
  id: string;
  workspaceId: string;
  name: string;
  priceVnd?: number;
  offer?: string;
  facts: string[];
  createdAt: string;
}

export interface AssetItem {
  id: string;
  workspaceId: string;
  productId: string;
  kind: "image";
  fileName: string;
  url: string;
  position: number;
  createdAt: string;
}

export interface ScriptSceneItem {
  id: string;
  index: number;
  narration: string;
  onScreenText?: string;
  assetId?: string;
}

export interface ScriptOptionItem {
  id: string;
  title: string;
  scenes: ScriptSceneItem[];
}

export interface RenderJobInfo {
  id: string;
  state: "waiting" | "active" | "completed" | "failed";
  progress: number;
  videoUrl?: string;
  durationSec?: number;
  failedReason?: string;
}

export interface ProjectItem {
  id: string;
  workspaceId: string;
  productId: string;
  productName: string;
  status: ProjectStatus;
  renderCount: number;
  selectedScript?: ScriptOptionItem;
  job?: RenderJobInfo;
  captionSuggestion?: {
    title: string;
    description: string;
    hashtags: string[];
  };
  aiLabeled: boolean;
  createdAt: string;
  updatedAt: string;
}
