import { Body, Controller, Delete, Get, HttpCode, Inject, NotFoundException, Param, Post } from "@nestjs/common";
import { ProductInputSchema, type ProductInput } from "@avs/domain";
import { WorkspaceId } from "../common/workspace";
import { ZodValidationPipe } from "../common/zod.pipe";
import { ProductsRepository } from "./products.repository";

@Controller("products")
export class ProductsController {
  // @Inject tường minh để chạy được cả khi test bằng vitest (không phát metadata kiểu).
  constructor(@Inject(ProductsRepository) private readonly repo: ProductsRepository) {}

  @Get()
  list(@WorkspaceId() ws: string) {
    return this.repo.list(ws);
  }

  @Post()
  create(@WorkspaceId() ws: string, @Body(new ZodValidationPipe(ProductInputSchema)) body: ProductInput) {
    return this.repo.create(ws, body);
  }

  @Get(":id")
  async get(@WorkspaceId() ws: string, @Param("id") id: string) {
    const p = await this.repo.get(ws, id);
    if (!p) throw new NotFoundException("Không tìm thấy sản phẩm");
    return p;
  }

  @Delete(":id")
  @HttpCode(204)
  async remove(@WorkspaceId() ws: string, @Param("id") id: string) {
    if (!(await this.repo.remove(ws, id))) throw new NotFoundException("Không tìm thấy sản phẩm");
  }
}
