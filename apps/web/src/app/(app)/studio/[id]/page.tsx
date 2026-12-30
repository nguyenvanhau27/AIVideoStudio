import {
  ProjectStudioView,
  type ProjectStudioInitialState,
} from "@/features/studio/project-studio-view";
import { isPreviewStateAllowed } from "@/lib/format";

type Params = Promise<{
  id: string;
}>;

type SearchParams = Promise<{
  state?: string | string[];
}>;

function parseProjectStudioState(
  raw?: string | string[],
): ProjectStudioInitialState {
  if (!isPreviewStateAllowed()) return "default";
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (
    value === "selected" ||
    value === "edit" ||
    value === "warning-scene" ||
    value === "generating" ||
    value === "loading" ||
    value === "empty" ||
    value === "error" ||
    value === "queued" ||
    value === "rendering" ||
    value === "done" ||
    value === "failed" ||
    value === "d04" ||
    value === "d05" ||
    value === "d06" ||
    value === "d13" ||
    value === "d16"
  ) {
    return value;
  }
  return "default";
}

export default async function ProjectStudioPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const [{ id }, resolvedSearch] = await Promise.all([params, searchParams]);
  const initialState = parseProjectStudioState(resolvedSearch.state);

  return <ProjectStudioView projectId={id} initialState={initialState} />;
}
