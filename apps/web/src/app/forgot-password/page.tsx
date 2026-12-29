import {
  ForgotPasswordView,
  type ForgotPasswordInitialState,
} from "@/features/auth/forgot-password-view";

type SearchParams = Promise<{
  state?: string | string[];
  email?: string | string[];
}>;

function parseForgotState(
  raw?: string | string[],
): ForgotPasswordInitialState {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (
    value === "error-required" ||
    value === "error-format" ||
    value === "loading" ||
    value === "sent"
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

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const resolved = await searchParams;
  const initialState = parseForgotState(resolved.state);
  const initialEmail = parseInitialEmail(resolved.email);

  return (
    <ForgotPasswordView
      initialState={initialState}
      initialEmail={initialEmail}
    />
  );
}
