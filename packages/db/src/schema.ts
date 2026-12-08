import { integer, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

// Quy ước: mọi bảng nghiệp vụ có workspace_id từ ngày đầu (để sau này thêm nhiều shop, nhiều người).
// Bảng người dùng và phiên đăng nhập do Better Auth tạo ở giai đoạn 2 (S8), nên chưa khai báo ở đây.

const id = () => uuid("id").primaryKey().defaultRandom();
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const workspaces = pgTable("workspaces", {
  id: id(),
  name: text("name").notNull(),
  createdAt: createdAt(),
});

export const shops = pgTable("shops", {
  id: id(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id),
  name: text("name").notNull(),
  brandKit: jsonb("brand_kit").$type<{ color?: string; tone?: string; bannedWords?: string[] }>(),
  createdAt: createdAt(),
});

export const products = pgTable("products", {
  id: id(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id),
  shopId: uuid("shop_id").references(() => shops.id),
  name: text("name").notNull(),
  priceVnd: integer("price_vnd"),
  offer: text("offer"),
  facts: jsonb("facts").$type<string[]>().notNull().default([]),
  createdAt: createdAt(),
});

export const assets = pgTable("assets", {
  id: id(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id),
  productId: uuid("product_id").references(() => products.id),
  kind: text("kind", { enum: ["image", "video"] }).notNull(),
  storagePath: text("storage_path").notNull(),
  createdAt: createdAt(),
});

export const projects = pgTable("projects", {
  id: id(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id),
  productId: uuid("product_id").notNull().references(() => products.id),
  status: text("status", { enum: ["draft", "awaiting_script", "rendering", "awaiting_review", "approved"] }).notNull().default("draft"),
  createdAt: createdAt(),
});

/** Kịch bản lưu theo phiên bản để sửa từng cảnh mà không mất bản cũ. */
export const scriptVersions = pgTable("script_versions", {
  id: id(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id),
  projectId: uuid("project_id").notNull().references(() => projects.id),
  version: integer("version").notNull(),
  title: text("title").notNull(),
  createdAt: createdAt(),
});

export const scenes = pgTable("scenes", {
  id: id(),
  workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id),
  scriptVersionId: uuid("script_version_id").notNull().references(() => scriptVersions.id),
  position: integer("position").notNull(),
  narration: text("narration").notNull(),
  onScreenText: text("on_screen_text"),
  assetId: uuid("asset_id").references(() => assets.id),
});
