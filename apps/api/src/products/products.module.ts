import { Module } from "@nestjs/common";
import { ProductsController } from "./products.controller";
import { InMemoryProductsRepository, ProductsRepository } from "./products.repository";

@Module({
  controllers: [ProductsController],
  providers: [{ provide: ProductsRepository, useClass: InMemoryProductsRepository }],
  exports: [ProductsRepository],
})
export class ProductsModule {}
