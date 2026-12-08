import { Injectable } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import type { Product, ProductInput } from "@avs/domain";

/**
 * Giao diện lưu sản phẩm. Giai đoạn 2 dùng bản trong bộ nhớ;
 * giai đoạn 3 viết bản Drizzle/PostgreSQL rồi đổi provider trong ProductsModule.
 */
export abstract class ProductsRepository {
  abstract list(workspaceId: string): Promise<Product[]>;
  abstract get(workspaceId: string, id: string): Promise<Product | undefined>;
  abstract create(workspaceId: string, input: ProductInput): Promise<Product>;
  abstract remove(workspaceId: string, id: string): Promise<boolean>;
}

@Injectable()
export class InMemoryProductsRepository extends ProductsRepository {
  private readonly items = new Map<string, Product>();

  async list(workspaceId: string) {
    return [...this.items.values()].filter((p) => p.workspaceId === workspaceId);
  }

  async get(workspaceId: string, id: string) {
    const p = this.items.get(id);
    // Luôn lọc theo workspace: không để người này thấy dữ liệu người khác.
    return p && p.workspaceId === workspaceId ? p : undefined;
  }

  async create(workspaceId: string, input: ProductInput) {
    const product: Product = { ...input, id: randomUUID(), workspaceId, createdAt: new Date().toISOString() };
    this.items.set(product.id, product);
    return product;
  }

  async remove(workspaceId: string, id: string) {
    const p = await this.get(workspaceId, id);
    return p ? this.items.delete(id) : false;
  }
}
