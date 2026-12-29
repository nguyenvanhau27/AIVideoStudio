import {
  MOCK_ASSETS,
  MOCK_PRODUCTS,
  MOCK_PROJECTS,
  MOCK_SESSION,
  MOCK_WORKSPACE_ID,
  buildMockScripts,
} from "./mock";
import type {
  AssetItem,
  ProductItem,
  ProjectItem,
  ScriptOptionItem,
  UserSession,
} from "./types";

const delay = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));

let sessionStore: UserSession | null = { ...MOCK_SESSION };
let productsStore: ProductItem[] = structuredClone(MOCK_PRODUCTS);
let assetsStore: AssetItem[] = structuredClone(MOCK_ASSETS);
let projectsStore: ProjectItem[] = structuredClone(MOCK_PROJECTS);

export const dataClient = {
  // --- AUTH ---
  async getSession(): Promise<UserSession | null> {
    await delay(120);
    return sessionStore;
  },

  async login(email: string, _password: string): Promise<UserSession> {
    await delay(400);
    sessionStore = {
      ...MOCK_SESSION,
      email: email.trim(),
    };
    return sessionStore;
  },

  async register(
    email: string,
    workspaceName: string,
    _password: string,
  ): Promise<UserSession> {
    await delay(500);
    sessionStore = {
      ...MOCK_SESSION,
      email: email.trim(),
      workspaceName: workspaceName.trim(),
    };
    return sessionStore;
  },

  async logout(): Promise<void> {
    await delay(150);
    sessionStore = null;
  },

  // --- PRODUCTS ---
  async listProducts(): Promise<ProductItem[]> {
    await delay(200);
    return [...productsStore];
  },

  async getProduct(id: string): Promise<ProductItem | undefined> {
    await delay(180);
    return productsStore.find((p) => p.id === id);
  },

  async createProduct(input: {
    name: string;
    priceVnd?: number;
    offer?: string;
    facts: string[];
  }): Promise<ProductItem> {
    await delay(300);
    const created: ProductItem = {
      id: `prod-${Date.now()}`,
      workspaceId: MOCK_WORKSPACE_ID,
      name: input.name.trim(),
      priceVnd: input.priceVnd,
      offer: input.offer?.trim() || undefined,
      facts: input.facts.map((f) => f.trim()).filter(Boolean),
      createdAt: new Date().toISOString(),
    };
    productsStore = [created, ...productsStore];
    return created;
  },

  async updateProduct(
    id: string,
    input: {
      name: string;
      priceVnd?: number;
      offer?: string;
      facts: string[];
    },
  ): Promise<ProductItem> {
    await delay(300);
    const index = productsStore.findIndex((p) => p.id === id);
    if (index === -1) throw new Error("Không tìm thấy sản phẩm");
    const updated: ProductItem = {
      ...productsStore[index]!,
      name: input.name.trim(),
      priceVnd: input.priceVnd,
      offer: input.offer?.trim() || undefined,
      facts: input.facts.map((f) => f.trim()).filter(Boolean),
    };
    productsStore[index] = updated;
    return updated;
  },

  async deleteProduct(id: string): Promise<void> {
    await delay(250);
    productsStore = productsStore.filter((p) => p.id !== id);
    assetsStore = assetsStore.filter((a) => a.productId !== id);
  },

  // --- ASSETS ---
  async listAssets(productId: string): Promise<AssetItem[]> {
    await delay(150);
    return assetsStore
      .filter((a) => a.productId === productId)
      .sort((a, b) => a.position - b.position);
  },

  async uploadAssets(
    productId: string,
    files: File[],
  ): Promise<{ uploaded: AssetItem[]; failedCount: number }> {
    await delay(450);
    const existing = assetsStore.filter((a) => a.productId === productId);
    let nextPos = existing.length;
    const uploaded: AssetItem[] = [];
    let failedCount = 0;

    for (const file of files) {
      const validType = ["image/jpeg", "image/png", "image/webp"].includes(
        file.type,
      );
      const validSize = file.size <= 10 * 1024 * 1024;
      if (!validType || !validSize || existing.length + uploaded.length >= 20) {
        failedCount += 1;
        continue;
      }
      const item: AssetItem = {
        id: `ast-${Date.now()}-${nextPos}`,
        workspaceId: MOCK_WORKSPACE_ID,
        productId,
        kind: "image",
        fileName: file.name,
        url: URL.createObjectURL(file),
        position: nextPos++,
        createdAt: new Date().toISOString(),
      };
      uploaded.push(item);
    }

    assetsStore = [...assetsStore, ...uploaded];
    return { uploaded, failedCount };
  },

  async reorderAssets(productId: string, orderedIds: string[]): Promise<void> {
    await delay(150);
    assetsStore = assetsStore.map((asset) => {
      if (asset.productId !== productId) return asset;
      const idx = orderedIds.indexOf(asset.id);
      return idx === -1 ? asset : { ...asset, position: idx };
    });
  },

  async deleteAsset(assetId: string): Promise<void> {
    await delay(200);
    assetsStore = assetsStore.filter((a) => a.id !== assetId);
  },

  // --- SCRIPTS ---
  async generateScripts(productId: string): Promise<ScriptOptionItem[]> {
    await delay(700);
    const product = productsStore.find((p) => p.id === productId);
    if (!product) throw new Error("Không tìm thấy sản phẩm");
    return buildMockScripts(product);
  },

  // --- PROJECTS & VIDEOS ---
  async listProjects(): Promise<ProjectItem[]> {
    await delay(200);
    return [...projectsStore];
  },

  async getProject(id: string): Promise<ProjectItem | undefined> {
    await delay(180);
    return projectsStore.find((p) => p.id === id);
  },

  async createProject(productId: string): Promise<ProjectItem> {
    await delay(250);
    const product = productsStore.find((p) => p.id === productId);
    if (!product) throw new Error("Không tìm thấy sản phẩm");
    const created: ProjectItem = {
      id: `proj-${Date.now()}`,
      workspaceId: MOCK_WORKSPACE_ID,
      productId: product.id,
      productName: product.name,
      status: "awaiting_script",
      renderCount: 0,
      aiLabeled: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    projectsStore = [created, ...projectsStore];
    return created;
  },

  async startRender(
    projectId: string,
    script: ScriptOptionItem,
  ): Promise<ProjectItem> {
    await delay(350);
    const index = projectsStore.findIndex((p) => p.id === projectId);
    if (index === -1) throw new Error("Không tìm thấy dự án");
    const current = projectsStore[index]!;
    const updated: ProjectItem = {
      ...current,
      status: "rendering",
      renderCount: current.renderCount + 1,
      selectedScript: script,
      job: {
        id: `vid-job-${Date.now()}`,
        state: "active",
        progress: 15,
      },
      updatedAt: new Date().toISOString(),
    };
    projectsStore[index] = updated;
    return updated;
  },

  async approveProject(projectId: string): Promise<ProjectItem> {
    await delay(250);
    const index = projectsStore.findIndex((p) => p.id === projectId);
    if (index === -1) throw new Error("Không tìm thấy dự án");
    const updated: ProjectItem = {
      ...projectsStore[index]!,
      status: "approved",
      updatedAt: new Date().toISOString(),
    };
    projectsStore[index] = updated;
    return updated;
  },
};
