import { Module } from "@nestjs/common";
import { ProductsModule } from "../products/products.module";
import { VideosController } from "./videos.controller";
import { VideosService } from "./videos.service";

@Module({ imports: [ProductsModule], controllers: [VideosController], providers: [VideosService] })
export class VideosModule {}
