import {
  StudioView,
  type StudioInitialState,
} from "@/features/studio/studio-view";

type SearchParams = Promise<{
  state?: string | string[];
  productId?: string | string[];
}>;

function parseStudioState(raw?: string | string[]): StudioInitialState {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (
    value === "step2" ||
    value === "step3" ||
    value === "loading" ||
    value === "empty" ||
    value === "error" ||
    value === "d11" ||
    value === "d12"
  ) {
    return value;
  }
  return "default";
}

function parseProductId(raw?: string | string[]): string | undefined {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return value?.trim() || undefined;
}

export default async function StudioPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const resolved = await searchParams;
  const initialState = parseStudioState(resolved.state);
  const initialProductId = parseProductId(resolved.productId);

  return (
    <StudioView
      initialState={initialState}
      initialProductId={initialProductId}
    />
  );
}
