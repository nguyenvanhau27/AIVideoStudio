import {
  ReviewView,
  type ReviewInitialState,
} from "@/features/review/review-view";
import { isPreviewStateAllowed } from "@/lib/format";

type SearchParams = Promise<{
  state?: string | string[];
}>;

function parseReviewState(raw?: string | string[]): ReviewInitialState {
  if (!isPreviewStateAllowed()) return "default"
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value === "loading" || value === "empty" || value === "error") {
    return value;
  }
  return "default";
}

export default async function ReviewPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const resolved = await searchParams;
  const initialState = parseReviewState(resolved.state);

  return <ReviewView initialState={initialState} />;
}
