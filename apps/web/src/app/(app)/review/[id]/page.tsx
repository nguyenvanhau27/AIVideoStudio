import {
  VideoReviewDetailView,
  type VideoReviewDetailInitialState,
} from "@/features/review/video-review-detail-view";
import { isPreviewStateAllowed } from "@/lib/format";

type Params = Promise<{
  id: string;
}>;

type SearchParams = Promise<{
  state?: string | string[];
}>;

function parseVideoReviewDetailState(
  raw?: string | string[],
): VideoReviewDetailInitialState {
  if (!isPreviewStateAllowed()) return "default";
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (
    value === "approved" ||
    value === "loading" ||
    value === "empty" ||
    value === "error" ||
    value === "d07" ||
    value === "d08" ||
    value === "d17"
  ) {
    return value;
  }
  return "default";
}

export default async function VideoReviewDetailPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const [{ id }, resolvedSearch] = await Promise.all([params, searchParams]);
  const initialState = parseVideoReviewDetailState(resolvedSearch.state);

  return (
    <VideoReviewDetailView
      projectId={id}
      initialState={initialState}
    />
  );
}

