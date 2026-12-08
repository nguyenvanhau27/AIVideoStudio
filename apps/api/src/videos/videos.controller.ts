import { Body, Controller, ForbiddenException, Get, Inject, NotFoundException, Param, Post } from "@nestjs/common";
import { ScriptSchema } from "@avs/domain";
import { z } from "zod";
import { WorkspaceId } from "../common/workspace";
import { ZodValidationPipe } from "../common/zod.pipe";
import { ProductsRepository } from "../products/products.repository";
import { VideosService } from "./videos.service";

const CreateVideoSchema = z.object({
  productId: z.string().min(1),
  script: ScriptSchema,
  /** Đường dẫn ảnh trong thư mục lưu trữ. Giai đoạn 2 (S8) sẽ thay bằng mã asset sau khi tải lên. */
  imagePaths: z.array(z.string().min(1)).min(1).max(20),
});
type CreateVideo = z.output<typeof CreateVideoSchema>;

@Controller("videos")
export class VideosController {
  constructor(
    @Inject(VideosService) private readonly videos: VideosService,
    @Inject(ProductsRepository) private readonly products: ProductsRepository,
  ) {}

  @Post()
  async create(@WorkspaceId() ws: string, @Body(new ZodValidationPipe(CreateVideoSchema)) body: CreateVideo) {
    if (!(await this.products.get(ws, body.productId))) throw new NotFoundException("Không tìm thấy sản phẩm");
    return this.videos.enqueue({ workspaceId: ws, ...body });
  }

  @Get(":id")
  async status(@WorkspaceId() ws: string, @Param("id") id: string) {
    const s = await this.videos.status(id);
    if (!s) throw new NotFoundException("Không tìm thấy video");
    if (s.workspaceId !== ws) throw new ForbiddenException();
    const { workspaceId: _ignored, ...publicFields } = s;
    return publicFields;
  }
}
