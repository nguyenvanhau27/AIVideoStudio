import {
  ProductDetailView,
  type ProductDetailInitialState,
} from "@/features/products/product-detail-view";
import { isPreviewStateAllowed } from "@/lib/format";

type Params = Promise<{
  id: string;
}>;

type SearchParams = Promise<{
  state?: string | string[];
}>;

function parseDetailState(
  raw?: string | string[],
): ProductDetailInitialState {
  if (!isPreviewStateAllowed()) return "default"
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (
    value === "loading" ||
    value === "empty" ||
    value === "uploading" ||
    value === "info" ||
    value === "edit" ||
    value === "video" ||
    value === "video-empty"
  ) {
    return value;
  }
  return "default";
}

export default async function ProductDetailPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const [{ id }, resolvedSearch] = await Promise.all([params, searchParams]);
  const initialState = parseDetailState(resolvedSearch.state);

  return <ProductDetailView productId={id} initialState={initialState} />;
}
