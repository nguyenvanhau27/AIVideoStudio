import { Module } from "@nestjs/common";
import { createScriptProvider } from "@avs/ai-providers";
import { ProductsModule } from "../products/products.module";
import { SCRIPT_PROVIDER, ScriptsController } from "./scripts.controller";

@Module({
  imports: [ProductsModule],
  controllers: [ScriptsController],
  // Có GEMINI_API_KEY thì dùng Gemini, không thì dùng bộ giả lập.
  providers: [{ provide: SCRIPT_PROVIDER, useFactory: () => createScriptProvider(process.env) }],
})
export class ScriptsModule {}
