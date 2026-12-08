import { Controller, Inject, NotFoundException, Param, Post } from "@nestjs/common";
import { type ScriptProvider } from "@avs/ai-providers";
import { WorkspaceId } from "../common/workspace";
import { ProductsRepository } from "../products/products.repository";

export const SCRIPT_PROVIDER = Symbol("SCRIPT_PROVIDER");

@Controller("products/:id/scripts")
export class ScriptsController {
  constructor(
    @Inject(ProductsRepository) private readonly products: ProductsRepository,
    @Inject(SCRIPT_PROVIDER) private readonly provider: ScriptProvider,
  ) {}

  /** Sinh 3 phương án kịch bản từ thông tin sản phẩm đã xác nhận. */
  @Post()
  async generate(@WorkspaceId() ws: string, @Param("id") id: string) {
    const product = await this.products.get(ws, id);
    if (!product) throw new NotFoundException("Không tìm thấy sản phẩm");
    return this.provider.generateScripts(product);
  }
}
