import {
  AccountView,
  type AccountInitialState,
} from "@/features/account/account-view";
import { isPreviewStateAllowed } from "@/lib/format";

type SearchParams = Promise<{
  state?: string | string[];
}>;

function parseAccountState(raw?: string | string[]): AccountInitialState {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!isPreviewStateAllowed()) return "default"
  if (
    value === "edited" ||
    value === "field-error" ||
    value === "saving" ||
    value === "security" ||
    value === "security-error" ||
    value === "workspace" ||
    value === "loading" ||
    value === "error" ||
    value === "logout"
  ) {
    return value;
  }
  return "default";
}

export default async function AccountPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const resolved = await searchParams;
  const initialState = parseAccountState(resolved.state);

  return <AccountView initialState={initialState} />;
}
