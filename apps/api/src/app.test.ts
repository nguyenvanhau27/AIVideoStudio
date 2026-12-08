import "reflect-metadata";
import { Test } from "@nestjs/testing";
import type { INestApplication } from "@nestjs/common";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AppModule } from "./app.module";

describe("API", () => {
  let app: INestApplication;
  let base: string;

  beforeAll(async () => {
    const mod = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = mod.createNestApplication();
    await app.listen(0);
    base = await app.getUrl();
  });
  afterAll(async () => {
    await app.close();
  });

  const post = (path: string, body: unknown, ws?: string) =>
    fetch(base + path, { method: "POST", headers: { "content-type": "application/json", ...(ws ? { "x-workspace-id": ws } : {}) }, body: JSON.stringify(body) });

  it("health trả ok", async () => {
    expect(await (await fetch(`${base}/health`)).json()).toMatchObject({ ok: true });
  });

  it("tạo sản phẩm, rồi sinh 3 kịch bản", async () => {
    const created = await post("/products", { name: "Bình giữ nhiệt", facts: ["Giữ nóng 12 giờ"] });
    expect(created.status).toBe(201);
    const product = (await created.json()) as { id: string };
    const scripts = (await (await post(`/products/${product.id}/scripts`, {})).json()) as unknown[];
    expect(scripts).toHaveLength(3);
  });

  it("từ chối dữ liệu sai với 400", async () => {
    const res = await post("/products", { name: "", price: -5 });
    expect(res.status).toBe(400);
  });

  it("không thấy sản phẩm của workspace khác", async () => {
    const created = await post("/products", { name: "Riêng tư" }, "shop-a");
    const { id } = (await created.json()) as { id: string };
    expect((await fetch(`${base}/products/${id}`, { headers: { "x-workspace-id": "shop-b" } })).status).toBe(404);
    expect((await fetch(`${base}/products/${id}`, { headers: { "x-workspace-id": "shop-a" } })).status).toBe(200);
  });
});
