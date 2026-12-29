"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, Mail, Play } from "lucide-react";
import { AuthLayout } from "@/components/shell/auth-layout";
import { Button, Input, LinkButton } from "@/components/ui";
import { ForgotPasswordInputSchema, toFieldErrors } from "@avs/domain";


export type ForgotPasswordInitialState =
  | "default"
  | "error-required"
  | "error-format"
  | "loading"
  | "sent";


export function ForgotPasswordView({
  initialState = "default",
  initialEmail,
}: {
  initialState?: ForgotPasswordInitialState;
  initialEmail?: string;
}) {
  const submitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [email, setEmail] = useState(() => {
    if (initialEmail) return initialEmail;
    if (initialState === "error-format") return "lan.nguyen@";
    if (initialState === "loading" || initialState === "sent") {
      return "lan.nguyen@email.com";
    }
    return "";
  });

  const [emailError, setEmailError] = useState<string | undefined>(() => {
    if (initialState === "error-required") return "Vui lòng nhập email.";
    if (initialState === "error-format") return "Email không hợp lệ.";
    return undefined;
  });

  const [loading, setLoading] = useState(initialState === "loading");
  const [sent, setSent] = useState(initialState === "sent");
  const [sentEmail, setSentEmail] = useState(() =>
    initialEmail?.trim() ? initialEmail.trim() : "lan.nguyen@email.com",
  );

  useEffect(() => {
    return () => {
      if (submitTimerRef.current) {
        clearTimeout(submitTimerRef.current);
      }
    };
  }, []);

  function validateForm(): boolean {
  const result = ForgotPasswordInputSchema.safeParse({ email });
  if (!result.success) {
    const errors = toFieldErrors(result.error);
    setEmailError(errors.email);
    return false;
  }
  setEmailError(undefined);
  return true;
}


  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    if (!validateForm()) return;

    const targetEmail = email.trim();
    setLoading(true);
    submitTimerRef.current = setTimeout(() => {
      setLoading(false);
      setSentEmail(targetEmail);
      setSent(true);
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

        {sent ? (
          <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-white px-6 py-8 text-center shadow-md md:p-8">
            <span
              className="flex h-12 w-12 items-center justify-center rounded-full bg-info-bg text-primary-600"
              aria-hidden="true"
            >
              <Mail className="h-6 w-6" />
            </span>

            <h1 className="mt-4 text-h2 text-slate-900">
              Kiểm tra hộp thư của bạn
            </h1>

            <p className="mt-2 text-body text-slate-600">
              Nếu địa chỉ <span className="text-label text-slate-900">{sentEmail}</span> đã
              đăng ký, chúng tôi đã gửi hướng dẫn đặt lại mật khẩu.
            </p>

            <p className="mt-3 text-caption text-slate-500">
              Không thấy email? Kiểm tra thư mục Spam hoặc thử lại sau 60 giây.
            </p>

            <div className="mt-6 w-full">
              <LinkButton href="/login" variant="primary" size="lg" fullWidth>
                Quay lại đăng nhập
              </LinkButton>
            </div>
          </div>
        ) : (
          <div className="md:rounded-xl md:border md:border-slate-200 md:bg-white md:p-8 md:shadow-md">
            <div className="flex flex-col gap-2">
              <h1 className="text-h1 text-slate-900">Quên mật khẩu</h1>
              <p className="text-body text-slate-600">
                Nhập email đã đăng ký. Chúng tôi sẽ gửi liên kết đặt lại mật khẩu
                cho bạn.
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              noValidate
              className="mt-6 flex flex-col gap-5"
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
                error={emailError}
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (emailError) setEmailError(undefined);
                }}
              />

              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                loading={loading}
              >
                Gửi liên kết đặt lại
              </Button>
            </form>

            <div className="mt-6 flex justify-center">
              <Link
                href="/login"
                className="inline-flex min-h-11 items-center gap-2 text-label text-slate-600 hover:text-slate-900 md:min-h-6"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Quay lại đăng nhập</span>
              </Link>
            </div>
          </div>
        )}
      </div>
    </AuthLayout>
  );
}
