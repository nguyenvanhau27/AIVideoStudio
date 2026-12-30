import { LoginView, type LoginInitialState } from "@/features/auth/login-view";
import { isPreviewStateAllowed } from "@/lib/format";

type SearchParams = Promise<{
  state?: string | string[];
  email?: string | string[];
}>;

function parseLoginState(raw?: string | string[]): LoginInitialState {
  if (!isPreviewStateAllowed()) return "default"
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (
    value === "filled" ||
    value === "loading" ||
    value === "validation" ||
    value === "error" ||
    value === "expired"
  ) {
    return value;
  }
  return "default";
}

function parseInitialEmail(raw?: string | string[]): string | undefined {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const resolved = await searchParams;
  const initialState = parseLoginState(resolved.state);
  const initialEmail = parseInitialEmail(resolved.email);

  return <LoginView initialState={initialState} initialEmail={initialEmail} />;
}
