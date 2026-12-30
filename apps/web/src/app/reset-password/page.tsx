import {
  ResetPasswordView,
  type ResetPasswordInitialState,
} from "@/features/auth/reset-password-view";
import { isPreviewStateAllowed } from "@/lib/format";

type SearchParams = Promise<{
  state?: string | string[];
}>;

function parseResetState(
  raw?: string | string[],
): ResetPasswordInitialState {
  if (!isPreviewStateAllowed()) return "default"
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (
    value === "error" ||
    value === "expired" ||
    value === "success"
  ) {
    return value;
  }
  return "default";
}

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const resolved = await searchParams;
  const initialState = parseResetState(resolved.state);

  return <ResetPasswordView initialState={initialState} />;
}
