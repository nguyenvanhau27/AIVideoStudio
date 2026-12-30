import {
  RegisterView,
  type RegisterInitialState,
} from "@/features/auth/register-view";
import { isPreviewStateAllowed } from "@/lib/format";

type SearchParams = Promise<{
  state?: string | string[];
}>;

function parseRegisterState(raw?: string | string[]): RegisterInitialState {
  if (!isPreviewStateAllowed()) return "default"
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (
    value === "filled" ||
    value === "loading" ||
    value === "validation" ||
    value === "error" ||
    value === "success"
  ) {
    return value;
  }
  return "default";
}

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const resolved = await searchParams;
  const initialState = parseRegisterState(resolved.state);

  return <RegisterView initialState={initialState} />;
}
