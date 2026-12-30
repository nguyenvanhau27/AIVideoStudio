import {
  DashboardView,
  type DashboardInitialState,
} from "@/features/dashboard/dashboard-view";
import { isPreviewStateAllowed } from "@/lib/format";

type SearchParams = Promise<{
  state?: string | string[];
}>;

function parseDashboardState(
  raw?: string | string[],
): DashboardInitialState {
  if (!isPreviewStateAllowed()) return "default"
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value === "loading" || value === "error") {
    return value;
  }
  if (value === "empty" || value === "newuser") {
    return "empty";
  }
  return "default";
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const resolved = await searchParams;
  const initialState = parseDashboardState(resolved.state);

  return <DashboardView initialState={initialState} />;
}
