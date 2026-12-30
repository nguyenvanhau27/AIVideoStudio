"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail, Play } from "lucide-react";
import { AuthLayout } from "@/components/shell/auth-layout";
import { Alert, Button, Checkbox, Input, PasswordInput } from "@/components/ui";
import { LoginInputSchema, toFieldErrors } from "@avs/domain";

export type LoginInitialState =
  | "default"
  | "filled"
  | "loading"
  | "validation"
  | "error"
  | "expired";


export function LoginView({
  initialState = "default",
  initialEmail,
}: {
  initialState?: LoginInitialState;
  initialEmail?: string;
}) {
  const router = useRouter();
  const submitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [email, setEmail] = useState(() => {
    if (initialEmail) {
      return initialEmail;
    }
    if (
      initialState === "filled" ||
      initialState === "loading" ||
      initialState === "error"
    ) {
      return "lan.nguyen@email.com";
    }
    return "";
  });
  const [password, setPassword] = useState(() =>
    initialState === "filled" ||
    initialState === "loading" ||
    initialState === "error"
      ? "123456"
      : "",
  );
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(initialState === "loading");
  const [emailError, setEmailError] = useState<string | undefined>(() =>
    initialState === "validation" ? "Vui lòng nhập email." : undefined,
  );
  const [passwordError, setPasswordError] = useState<string | undefined>(() =>
    initialState === "validation" ? "Vui lòng nhập mật khẩu." : undefined,
  );
  const [authError, setAuthError] = useState(initialState === "error");
  const [sessionExpired, setSessionExpired] = useState(
    initialState === "expired",
  );

  useEffect(() => {
    return () => {
      if (submitTimerRef.current) {
        clearTimeout(submitTimerRef.current);
      }
    };
  }, []);

  function validateForm(): boolean {
    const result = LoginInputSchema.safeParse({ email, password });
    if (!result.success) {
      const errors = toFieldErrors(result.error);
      setEmailError(errors.email);
      setPasswordError(errors.password);
      return false;
    }
    setEmailError(undefined);
    setPasswordError(undefined);
    return true;
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    setAuthError(false);
    setSessionExpired(false);

    if (!validateForm()) {
      return;
    }

    setLoading(true);
    submitTimerRef.current = setTimeout(() => {
      router.push("/dashboard");
    }, 800);
  }

  return (
    <AuthLayout>
      <div className="mx-auto w-full max-w-md md:rounded-xl md:border md:border-slate-200 md:bg-white md:p-8 md:shadow-md">
        <div className="mb-6 flex items-center justify-center gap-3 md:hidden">
          <span
            className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-600 text-white"
            aria-hidden="true"
          >
            <Play className="h-5 w-5 fill-current" />
          </span>
          <span className="text-h3 text-slate-900">AdStudio VN</span>
        </div>

        <div className="flex flex-col gap-2">
          <h1 className="text-h1 text-slate-900">Đăng nhập</h1>
          <p className="text-body text-slate-600">
            Chào mừng bạn quay lại. Đăng nhập để tiếp tục tạo video.
          </p>
        </div>

        {sessionExpired ? (
          <Alert
            tone="info"
            title="Phiên đăng nhập đã hết hạn"
            className="mt-6"
          >
            Vui lòng đăng nhập lại để tiếp tục.
          </Alert>
        ) : null}

        {authError ? (
          <Alert
            tone="danger"
            title="Đăng nhập không thành công"
            className="mt-6"
          >
            Email hoặc mật khẩu không đúng. Vui lòng thử lại.
          </Alert>
        ) : null}

        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-6 flex flex-col gap-5"
        >
          <Input
            label="Email"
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
              if (authError) setAuthError(false);
            }}
          />

          <PasswordInput
            label="Mật khẩu"
            name="password"
            autoComplete="current-password"
            placeholder="Nhập mật khẩu"
            value={password}
            disabled={loading}
            error={passwordError}
            onChange={(event) => {
              setPassword(event.target.value);
              if (passwordError) setPasswordError(undefined);
              if (authError) setAuthError(false);
            }}
          />

          <div className="flex items-center justify-between gap-4">
            <Checkbox
              name="rememberMe"
              label="Ghi nhớ đăng nhập"
              checked={rememberMe}
              disabled={loading}
              onChange={(event) => setRememberMe(event.target.checked)}
            />

            <Link
              href="/forgot-password"
              className="inline-flex min-h-11 items-center text-label text-primary-600 hover:text-primary-700 whitespace-nowrap md:min-h-6"
            >
              Quên mật khẩu?
            </Link>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={loading}
          >
            Đăng nhập
          </Button>
        </form>

        <p className="mt-6 text-center text-body text-slate-600">
          Chưa có tài khoản?{" "}
          <Link
            href="/register"
            className="text-label text-primary-600 underline underline-offset-4 hover:text-primary-700"
          >
            Đăng ký
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
