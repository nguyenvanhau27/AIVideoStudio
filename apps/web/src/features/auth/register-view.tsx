"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Mail, Play } from "lucide-react";
import { AuthLayout } from "@/components/shell/auth-layout";
import { RegisterInputSchema, toFieldErrors } from "@avs/domain";
import {
  Alert,
  Button,
  Checkbox,
  Input,
  PasswordInput,
  Spinner,
  StrengthMeter,
} from "@/components/ui";

export type RegisterInitialState =
  | "default"
  | "filled"
  | "loading"
  | "validation"
  | "error"
  | "success";


export function RegisterView({
  initialState = "default",
}: {
  initialState?: RegisterInitialState;
}) {
  const router = useRouter();
  const submitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [email, setEmail] = useState(() => {
    if (
      initialState === "filled" ||
      initialState === "loading" ||
      initialState === "error"
    ) {
      return "lan.nguyen@email.com";
    }
    if (initialState === "validation") {
      return "lan.nguyen@";
    }
    return "";
  });

  const [workspaceName, setWorkspaceName] = useState(() =>
    initialState === "filled" ||
    initialState === "loading" ||
    initialState === "error"
      ? "Cửa hàng Hoa Mai"
      : "",
  );

  const [password, setPassword] = useState(() => {
    if (
      initialState === "filled" ||
      initialState === "loading" ||
      initialState === "error"
    ) {
      return "HoaMai2026!";
    }
    if (initialState === "validation") {
      return "12345";
    }
    return "";
  });

  const [confirmPassword, setConfirmPassword] = useState(() => {
    if (
      initialState === "filled" ||
      initialState === "loading" ||
      initialState === "error"
    ) {
      return "HoaMai2026!";
    }
    if (initialState === "validation") {
      return "54321";
    }
    return "";
  });

  const [acceptedTerms, setAcceptedTerms] = useState(
    initialState === "filled" ||
      initialState === "loading" ||
      initialState === "error",
  );

  const [loading, setLoading] = useState(initialState === "loading");
  const [succeeded, setSucceeded] = useState(initialState === "success");
  const [duplicateEmail, setDuplicateEmail] = useState(
    initialState === "error",
  );

  const [emailError, setEmailError] = useState<string | undefined>(() =>
    initialState === "validation" ? "Email không hợp lệ." : undefined,
  );
  const [workspaceError, setWorkspaceError] = useState<string | undefined>(
    () =>
      initialState === "validation"
        ? "Vui lòng nhập tên không gian làm việc."
        : undefined,
  );
  const [passwordError, setPasswordError] = useState<string | undefined>(() =>
    initialState === "validation"
      ? "Mật khẩu cần tối thiểu 8 ký tự."
      : undefined,
  );
  const [confirmError, setConfirmError] = useState<string | undefined>(() =>
    initialState === "validation" ? "Mật khẩu nhập lại không khớp." : undefined,
  );
  const [termsError, setTermsError] = useState<string | undefined>(() =>
    initialState === "validation" ? "Bạn cần đồng ý để tiếp tục." : undefined,
  );

  useEffect(() => {
    return () => {
      if (submitTimerRef.current) {
        clearTimeout(submitTimerRef.current);
      }
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);
  function validateForm(): boolean {
    const result = RegisterInputSchema.safeParse({
      email,
      workspaceName,
      password,
      confirmPassword,
      acceptedTerms,
    });
    if (!result.success) {
      const errors = toFieldErrors(result.error);
      setEmailError(errors.email);
      setWorkspaceError(errors.workspaceName);
      setPasswordError(errors.password);
      setConfirmError(errors.confirmPassword);
      setTermsError(errors.acceptedTerms);
      return false;
    }
    setEmailError(undefined);
    setWorkspaceError(undefined);
    setPasswordError(undefined);
    setConfirmError(undefined);
    setTermsError(undefined);
    return true;
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading || succeeded) return;

    setDuplicateEmail(false);

    if (!validateForm()) {
      return;
    }

    const registeredEmail = email.trim();
    setLoading(true);
    submitTimerRef.current = setTimeout(() => {
      setLoading(false);
      setSucceeded(true);
      redirectTimerRef.current = setTimeout(() => {
        router.push(`/login?email=${encodeURIComponent(registeredEmail)}`);
      }, 800);
    }, 800);
  }

  return (
    <AuthLayout>
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 flex items-center justify-center gap-3 md:hidden">
          <span
            className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-600 text-white"
            aria-hidden="true"
          >
            <Play className="h-5 w-5 fill-current" />
          </span>
          <span className="text-h3 text-slate-900">AdStudio VN</span>
        </div>

        {succeeded ? (
          <div className="flex flex-col items-center rounded-lg border border-slate-200 bg-white px-6 py-10 text-center shadow-md">
            <span
              className="flex h-12 w-12 items-center justify-center rounded-full bg-success-bg text-success"
              aria-hidden="true"
            >
              <Check className="h-6 w-6" />
            </span>
            <h1 className="mt-4 text-h2 text-slate-900">
              Tạo tài khoản thành công
            </h1>
            <p className="mt-2 text-body text-slate-600">
              Đang chuyển bạn đến trang tổng quan...
            </p>
            <Spinner className="mt-4" />
          </div>
        ) : (
          <div className="md:rounded-xl md:border md:border-slate-200 md:bg-white md:p-8 md:shadow-md">
            <div className="flex flex-col gap-2">
              <h1 className="text-h1 text-slate-900">Tạo tài khoản</h1>
              <p className="text-body text-slate-600">
                Chỉ mất 1 phút. Bạn sẽ có không gian làm việc riêng cho cửa hàng
                của mình.
              </p>
            </div>

            {duplicateEmail ? (
              <Alert
                tone="danger"
                title="Email đã được đăng ký"
                className="mt-6"
                action={
                  <Link
                    href="/login"
                    className="text-label text-primary-600 hover:text-primary-700"
                  >
                    Đăng nhập
                  </Link>
                }
              >
                Hãy đăng nhập hoặc dùng email khác.
              </Alert>
            ) : null}

            <form
              onSubmit={handleSubmit}
              noValidate
              className="mt-6 flex flex-col gap-4"
            >
              <Input
                label="Email"
                required
                type="email"
                name="email"
                autoComplete="email"
                placeholder="ten@email.com"
                leftIcon={<Mail className="h-4 w-4" />}
                value={email}
                disabled={loading}
                error={emailError ?? (duplicateEmail ? " " : undefined)}
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (emailError) setEmailError(undefined);
                  if (duplicateEmail) setDuplicateEmail(false);
                }}
              />

              <Input
                label="Tên không gian làm việc"
                required
                type="text"
                name="workspaceName"
                placeholder="Ví dụ: Cửa hàng Hoa Mai"
                helper="Tên cửa hàng hoặc thương hiệu của bạn. Có thể đổi sau."
                value={workspaceName}
                disabled={loading}
                error={workspaceError}
                onChange={(event) => {
                  setWorkspaceName(event.target.value);
                  if (workspaceError) setWorkspaceError(undefined);
                }}
              />

              <div className="flex flex-col gap-2">
                <PasswordInput
                  label="Mật khẩu"
                  required
                  name="password"
                  autoComplete="new-password"
                  placeholder="Tối thiểu 8 ký tự"
                  value={password}
                  disabled={loading}
                  error={passwordError}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    if (passwordError) setPasswordError(undefined);
                    if (
                      confirmError &&
                      confirmPassword === event.target.value
                    ) {
                      setConfirmError(undefined);
                    }
                  }}
                />
                <StrengthMeter password={password} />
                <p className="text-caption text-slate-500">
                  Dùng tối thiểu 8 ký tự, nên có cả chữ và số.
                </p>
              </div>

              <PasswordInput
                label="Nhập lại mật khẩu"
                required
                name="confirmPassword"
                autoComplete="new-password"
                placeholder="Nhập lại mật khẩu"
                value={confirmPassword}
                disabled={loading}
                error={confirmError}
                onChange={(event) => {
                  setConfirmPassword(event.target.value);
                  if (confirmError) setConfirmError(undefined);
                }}
              />

              <Checkbox
                name="acceptedTerms"
                checked={acceptedTerms}
                disabled={loading}
                error={termsError}
                onChange={(event) => {
                  setAcceptedTerms(event.target.checked);
                  if (termsError) setTermsError(undefined);
                }}
                label={
                  <span>
                    Tôi đồng ý với{" "}
                    <Link
                      href="/terms"
                      className="text-label text-primary-600 underline underline-offset-4 hover:text-primary-700"
                    >
                      Điều khoản sử dụng
                    </Link>{" "}
                    và{" "}
                    <Link
                      href="/privacy"
                      className="text-label text-primary-600 underline underline-offset-4 hover:text-primary-700"
                    >
                      Chính sách bảo mật
                    </Link>
                  </span>
                }
              />

              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                loading={loading}
              >
                Tạo tài khoản
              </Button>
            </form>

            <p className="mt-6 text-center text-body text-slate-600">
              Đã có tài khoản?{" "}
              <Link
                href="/login"
                className="text-label text-slate-900 underline underline-offset-4 hover:text-primary-600"
              >
                Đăng nhập
              </Link>
            </p>
          </div>
        )}
      </div>
    </AuthLayout>
  );
}
