import {
  NewProductView,
  type NewProductInitialState,
} from "@/features/products/new-product-view";

type SearchParams = Promise<{
  state?: string | string[];
}>;

function parseNewProductState(
  raw?: string | string[],
): NewProductInitialState {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (
    value === "filled" ||
    value === "error" ||
    value === "saving"
  ) {
    return value;
  }
  return "default";
}

export default async function NewProductPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const resolved = await searchParams;
  const initialState = parseNewProductState(resolved.state);

  return <NewProductView initialState={initialState} />;
}
