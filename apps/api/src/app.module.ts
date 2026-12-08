import { Module } from "@nestjs/common";
import { HealthController } from "./health/health.controller";
import { ProductsModule } from "./products/products.module";
import { ScriptsModule } from "./scripts/scripts.module";
import { VideosModule } from "./videos/videos.module";

@Module({
  imports: [ProductsModule, ScriptsModule, VideosModule],
  controllers: [HealthController],
})
export class AppModule {}
