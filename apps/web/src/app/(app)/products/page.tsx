import {
  ProductsView,
  type ProductsInitialState,
} from "@/features/products/products-view";
import { isPreviewStateAllowed } from "@/lib/format";

type SearchParams = Promise<{
  state?: string | string[];
}>;

function parseProductsState(
  raw?: string | string[],
): ProductsInitialState {
  if (!isPreviewStateAllowed()) return "default"
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (
    value === "loading" ||
    value === "empty" ||
    value === "error"
  ) {
    return value;
  }
  return "default";
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const resolved = await searchParams;
  const initialState = parseProductsState(resolved.state);

  return <ProductsView initialState={initialState} />;
}
