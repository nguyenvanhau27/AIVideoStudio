"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { AlertTriangle, Check, Play } from "lucide-react";
import { AuthLayout } from "@/components/shell/auth-layout";
import { ResetPasswordInputSchema, toFieldErrors } from "@avs/domain";

import {
  Button,
  LinkButton,
  PasswordInput,
  StrengthMeter,
} from "@/components/ui";

export type ResetPasswordInitialState =
  | "default"
  | "error"
  | "expired"
  | "success";

export function ResetPasswordView({
  initialState = "default",
}: {
  initialState?: ResetPasswordInitialState;
}) {
  const submitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [password, setPassword] = useState(() =>
    initialState === "error" ? "12345" : "",
  );
  const [confirmPassword, setConfirmPassword] = useState(() =>
    initialState === "error" ? "54321" : "",
  );

  const [passwordError, setPasswordError] = useState<string | undefined>(() =>
    initialState === "error" ? "Mật khẩu cần tối thiểu 8 ký tự." : undefined,
  );
  const [confirmError, setConfirmError] = useState<string | undefined>(() =>
    initialState === "error" ? "Mật khẩu nhập lại không khớp." : undefined,
  );

  const [loading, setLoading] = useState(false);
  const [expired] = useState(initialState === "expired");
  const [succeeded, setSucceeded] = useState(initialState === "success");

  useEffect(() => {
    return () => {
      if (submitTimerRef.current) {
        clearTimeout(submitTimerRef.current);
      }
    };
  }, []);
  function validateForm(): boolean {
    const result = ResetPasswordInputSchema.safeParse({
      password,
      confirmPassword,
    });
    if (!result.success) {
      const errors = toFieldErrors(result.error);
      setPasswordError(errors.password);
      setConfirmError(errors.confirmPassword);
      return false;
    }
    setPasswordError(undefined);
    setConfirmError(undefined);
    return true;
  }


  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading || succeeded) return;
    if (!validateForm()) return;

    setLoading(true);
    submitTimerRef.current = setTimeout(() => {
      setLoading(false);
      setSucceeded(true);
    }, 800);
  }

  return (
    <AuthLayout>
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 flex justify-center md:hidden">
          <Link
            href="/"
            aria-label="Về trang chủ AdStudio VN"
            className="inline-flex min-h-11 items-center gap-3 rounded-lg px-2 py-1 hover:opacity-90"
          >
            <span
              className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-600 text-white"
              aria-hidden="true"
            >
              <Play className="h-5 w-5 fill-current" />
            </span>
            <span className="text-h3 text-slate-900">AdStudio VN</span>
          </Link>
        </div>

        {expired ? (
          <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-white px-6 py-8 text-center shadow-md md:p-8">
            <span
              className="flex h-12 w-12 items-center justify-center rounded-full bg-warning-bg text-warning"
              aria-hidden="true"
            >
              <AlertTriangle className="h-6 w-6" />
            </span>

            <h1 className="mt-4 text-h2 text-slate-900">
              Liên kết đã hết hạn hoặc không hợp lệ
            </h1>

            <p className="mt-2 text-body text-slate-600">
              Liên kết đặt lại mật khẩu chỉ có hiệu lực trong 1 giờ và dùng một
              lần.
            </p>

            <div className="mt-6 w-full">
              <LinkButton
                href="/forgot-password"
                variant="primary"
                size="lg"
                fullWidth
              >
                Gửi lại liên kết
              </LinkButton>
            </div>
          </div>
        ) : succeeded ? (
          <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-white px-6 py-8 text-center shadow-md md:p-8">
            <span
              className="flex h-12 w-12 items-center justify-center rounded-full bg-success-bg text-success"
              aria-hidden="true"
            >
              <Check className="h-6 w-6" />
            </span>

            <h1 className="mt-4 text-h2 text-slate-900">
              Đặt lại mật khẩu thành công
            </h1>

            <p className="mt-2 text-body text-slate-600">
              Bạn có thể đăng nhập bằng mật khẩu mới ngay bây giờ.
            </p>

            <div className="mt-6 w-full">
              <LinkButton href="/login" variant="primary" size="lg" fullWidth>
                Đăng nhập ngay
              </LinkButton>
            </div>
          </div>
        ) : (
          <div className="md:rounded-xl md:border md:border-slate-200 md:bg-white md:p-8 md:shadow-md">
            <div className="flex flex-col gap-2">
              <h1 className="text-h1 text-slate-900">Đặt lại mật khẩu</h1>
              <p className="text-body text-slate-600">
                Nhập mật khẩu mới cho tài khoản của bạn.
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              noValidate
              className="mt-6 flex flex-col gap-5"
            >
              <div className="flex flex-col gap-2">
                <PasswordInput
                  label="Mật khẩu mới"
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
                label="Nhập lại mật khẩu mới"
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

              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                loading={loading}
              >
                Cập nhật mật khẩu
              </Button>
            </form>
          </div>
        )}
      </div>
    </AuthLayout>
  );
}
