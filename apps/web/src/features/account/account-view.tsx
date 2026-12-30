"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";
import { Camera, Check, LogOut, Sparkles, User } from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  Input,
  PasswordInput,
  Progress,
  Skeleton,
  StrengthMeter,
  Tabs,
  useToast,
} from "@/components/ui";
import { useAppToasts } from "@/lib/app-toasts";
import { dataClient } from "@/lib/data-client";
import type { UserSession } from "@/lib/types";

export type AccountInitialState =
  | "default"
  | "edited"
  | "field-error"
  | "saving"
  | "security"
  | "security-error"
  | "workspace"
  | "loading"
  | "error"
  | "logout";

type AccountTab = "profile" | "security" | "workspace";

export function AccountView({
  initialState = "default",
}: {
  initialState?: AccountInitialState;
}) {
  const router = useRouter();
  const toasts = useAppToasts();
  const toast = useToast();
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const [viewState, setViewState] = useState<"default" | "loading" | "error">(
    () => {
      if (initialState === "error") return "error";
      return "loading";
    },
  );

  const [activeTab, setActiveTab] = useState<AccountTab>(() => {
    if (initialState === "security" || initialState === "security-error") {
      return "security";
    }
    if (initialState === "workspace") {
      return "workspace";
    }
    return "profile";
  });

  const [session, setSession] = useState<UserSession | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  // Tab 1: Hồ sơ
  const [displayName, setDisplayName] = useState("");
  const [savedDisplayName, setSavedDisplayName] = useState("");
  const [displayNameError, setDisplayNameError] = useState<string | undefined>(
    () =>
      initialState === "field-error"
        ? "Vui lòng nhập họ và tên."
        : undefined,
  );
  const [savingProfile, setSavingProfile] = useState(
    initialState === "saving",
  );

  // Tab 2: Bảo mật
  const [currentPassword, setCurrentPassword] = useState(() =>
    initialState === "security-error" ? "123456" : "",
  );
  const [newPassword, setNewPassword] = useState(() =>
    initialState === "security-error" ? "12345" : "",
  );
  const [confirmPassword, setConfirmPassword] = useState(() =>
    initialState === "security-error" ? "54321" : "",
  );
  const [currentPasswordError, setCurrentPasswordError] = useState<
    string | undefined
  >();
  const [newPasswordError, setNewPasswordError] = useState<string | undefined>(
    () =>
      initialState === "security-error"
        ? "Mật khẩu mới cần tối thiểu 8 ký tự."
        : undefined,
  );
  const [confirmPasswordError, setConfirmPasswordError] = useState<
    string | undefined
  >(() =>
    initialState === "security-error"
      ? "Mật khẩu nhập lại không khớp."
      : undefined,
  );
  const [savingPassword, setSavingPassword] = useState(false);

  // Tab 3: Không gian làm việc
  const [workspaceName, setWorkspaceName] = useState("");
  const [savedWorkspaceName, setSavedWorkspaceName] = useState("");
  const [workspaceNameError, setWorkspaceNameError] = useState<
    string | undefined
  >();
  const [savingWorkspace, setSavingWorkspace] = useState(false);

  // Dialogs
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(
    initialState === "logout",
  );
  const [pendingTab, setPendingTab] = useState<AccountTab | null>(null);

  const loadAccount = useCallback(async () => {
    if (initialState === "loading") {
      setViewState("loading");
      return;
    }

    setViewState("loading");
    try {
      const current = await dataClient.getSession();
      setSession(current);

      const baseName = current?.displayName ?? "Nguyễn Thị Lan";
      const baseWorkspace = current?.workspaceName ?? "Cửa hàng Hoa Mai";

      setSavedDisplayName(baseName);
      setSavedWorkspaceName(baseWorkspace);

      if (initialState === "edited" || initialState === "saving") {
        setDisplayName(`${baseName} (Chủ shop)`);
      } else if (initialState === "field-error") {
        setDisplayName("");
      } else {
        setDisplayName(baseName);
      }

      setWorkspaceName(baseWorkspace);
      setViewState("default");
    } catch {
      setViewState("error");
      toasts.networkError(() => {
        void loadAccount();
      });
    }
  }, [initialState, toasts]);

  useEffect(() => {
    if (initialState === "error") {
      setViewState("error");
      return;
    }
    void loadAccount();
  }, [initialState, loadAccount]);

  const isProfileDirty = displayName.trim() !== savedDisplayName.trim();
  const isWorkspaceDirty = workspaceName.trim() !== savedWorkspaceName.trim();
  const isSecurityDirty =
    currentPassword.length > 0 ||
    newPassword.length > 0 ||
    confirmPassword.length > 0;

  function hasUnsavedChanges(tab: AccountTab): boolean {
    if (tab === "profile") return isProfileDirty;
    if (tab === "security") return isSecurityDirty;
    return isWorkspaceDirty;
  }

  function handleTabChange(nextTab: AccountTab) {
    if (nextTab === activeTab) return;
    if (hasUnsavedChanges(activeTab)) {
      setPendingTab(nextTab);
      return;
    }
    setActiveTab(nextTab);
  }

  function handleConfirmLeaveTab() {
    const target = pendingTab;
    setPendingTab(null);

    // Khôi phục lại dữ liệu đã lưu của tab cũ
    setDisplayName(savedDisplayName);
    setDisplayNameError(undefined);
    setWorkspaceName(savedWorkspaceName);
    setWorkspaceNameError(undefined);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setCurrentPasswordError(undefined);
    setNewPasswordError(undefined);
    setConfirmPasswordError(undefined);

    if (target) {
      setActiveTab(target);
    }
  }

  function handleAvatarFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    const validType = ["image/jpeg", "image/png", "image/webp"].includes(
      file.type,
    );
    const validSize = file.size <= 5 * 1024 * 1024;
    if (!validType || !validSize) {
      toast({
        tone: "danger",
        title: "Không thể tải ảnh lên",
        text: "Chỉ hỗ trợ ảnh JPG, PNG, WebP tối đa 5 MB.",
      });
      event.target.value = "";
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setAvatarUrl(previewUrl);
    toasts.uploadedAssets(1, 1);
    event.target.value = "";
  }

  async function handleSaveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingProfile) return;

    const trimmed = displayName.trim();
    if (!trimmed) {
      setDisplayNameError("Vui lòng nhập họ và tên.");
      return;
    }
    if (trimmed.length > 100) {
      setDisplayNameError("Họ và tên tối đa 100 ký tự.");
      return;
    }

    setDisplayNameError(undefined);
    setSavingProfile(true);
    try {
      const updated = await dataClient.updateProfile({
        displayName: trimmed,
        workspaceName: savedWorkspaceName,
      });
      setSession(updated);
      setDisplayName(updated.displayName);
      setSavedDisplayName(updated.displayName);
      toasts.saved("Đã cập nhật thông tin hồ sơ.");
    } catch {
      toasts.networkError(() => {
        // Cho phép bấm Lưu lại
      });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingPassword) return;

    let valid = true;
    if (!currentPassword) {
      setCurrentPasswordError("Vui lòng nhập mật khẩu hiện tại.");
      valid = false;
    } else {
      setCurrentPasswordError(undefined);
    }

    if (!newPassword) {
      setNewPasswordError("Vui lòng nhập mật khẩu mới.");
      valid = false;
    } else if (newPassword.length < 8) {
      setNewPasswordError("Mật khẩu mới cần tối thiểu 8 ký tự.");
      valid = false;
    } else {
      setNewPasswordError(undefined);
    }

    if (!confirmPassword) {
      setConfirmPasswordError("Vui lòng nhập lại mật khẩu mới.");
      valid = false;
    } else if (newPassword !== confirmPassword) {
      setConfirmPasswordError("Mật khẩu nhập lại không khớp.");
      valid = false;
    } else {
      setConfirmPasswordError(undefined);
    }

    if (!valid) return;

    setSavingPassword(true);
    await new Promise((resolve) => setTimeout(resolve, 400));
    setSavingPassword(false);

    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    toast({
      tone: "success",
      title: "Đã cập nhật mật khẩu",
      text: "Mật khẩu mới của bạn đã được lưu.",
    });
  }

  async function handleSaveWorkspace(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingWorkspace) return;

    const trimmed = workspaceName.trim();
    if (!trimmed) {
      setWorkspaceNameError("Vui lòng nhập tên không gian làm việc.");
      return;
    }
    if (trimmed.length > 100) {
      setWorkspaceNameError("Tên không gian làm việc tối đa 100 ký tự.");
      return;
    }

    setWorkspaceNameError(undefined);
    setSavingWorkspace(true);
    try {
      const updated = await dataClient.updateProfile({
        displayName: savedDisplayName,
        workspaceName: trimmed,
      });
      setSession(updated);
      setWorkspaceName(updated.workspaceName);
      setSavedWorkspaceName(updated.workspaceName);
      toasts.saved("Đã cập nhật tên không gian làm việc.");
    } catch {
      toasts.networkError(() => {
        // Cho phép bấm Lưu lại
      });
    } finally {
      setSavingWorkspace(false);
    }
  }

  async function handleConfirmLogout() {
    setLogoutDialogOpen(false);
    await dataClient.logout();
    router.push("/login");
  }

  /* ---------- LOADING STATE (S15 Loading) ---------- */
  if (viewState === "loading") {
    return (
      <div
        className="mx-auto flex w-full max-w-3xl flex-col gap-6"
        aria-busy="true"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex flex-col gap-2">
            <Skeleton className="h-8 w-44" />
            <Skeleton className="h-5 w-72" />
          </div>
          <Skeleton className="h-10 w-28" />
        </div>
        <Skeleton className="h-10 w-80" />
        <Card className="flex flex-col gap-5 p-6">
          <div className="flex items-center gap-4">
            <Skeleton className="h-16 w-16 rounded-full" />
            <div className="flex flex-col gap-2">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-4 w-56" />
            </div>
          </div>
          <Skeleton className="h-10 w-full rounded-md" />
          <Skeleton className="h-10 w-full rounded-md" />
          <Skeleton className="h-10 w-32 rounded-md" />
        </Card>
      </div>
    );
  }

  /* ---------- ERROR STATE ---------- */
  if (viewState === "error") {
    return (
      <div className="mx-auto mt-6 w-full max-w-md md:mt-12">
        <Card className="flex flex-col gap-4 p-6">
          <Alert tone="danger" title="Không tải được thông tin tài khoản" />
          <Button
            type="button"
            variant="outline"
            size="md"
            fullWidth
            onClick={() => {
              void loadAccount();
            }}
          >
            Thử lại
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      {/* Page Header & Logout Button */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-h1 text-slate-900">Tài khoản</h2>
          <p className="mt-1 text-body text-slate-600">
            Quản lý hồ sơ cá nhân, bảo mật và không gian làm việc của bạn.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="md"
          icon={<LogOut className="h-4 w-4" />}
          onClick={() => setLogoutDialogOpen(true)}
          className="w-full text-danger hover:bg-danger-bg md:w-auto"
        >
          Đăng xuất
        </Button>
      </div>

      {/* 3 Tabs: Hồ sơ | Bảo mật | Không gian làm việc */}
      <Tabs
        value={activeTab}
        onChange={handleTabChange}
        tabs={[
          { value: "profile", label: "Hồ sơ" },
          { value: "security", label: "Bảo mật" },
          { value: "workspace", label: "Không gian làm việc" },
        ]}
      />

      {/* =====================================================================
          TAB 1: HỒ SƠ (Default / Edited / FieldError / Saving)
         ===================================================================== */}
      {activeTab === "profile" ? (
        <Card className="p-4 md:p-6">
          <form
            onSubmit={(event) => {
              void handleSaveProfile(event);
            }}
            noValidate
            className="flex flex-col gap-6"
          >
            {/* Avatar Upload Row */}
            <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-center md:justify-between">
              <div className="flex items-center gap-4">
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handleAvatarFileChange}
                />

                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={savedDisplayName}
                    className="h-16 w-16 shrink-0 rounded-full object-cover border border-slate-200"
                  />
                ) : (
                  <div
                    className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-600"
                    aria-hidden="true"
                  >
                    <User className="h-7 w-7" />
                  </div>
                )}

                <div>
                  <p className="text-label text-slate-900">
                    {savedDisplayName}
                  </p>
                  <p className="mt-0.5 text-caption text-slate-500">
                    JPG, PNG hoặc WebP · Tối đa 5 MB
                  </p>
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={savingProfile}
                icon={<Camera className="h-4 w-4" />}
                onClick={() => avatarInputRef.current?.click()}
                className="w-full md:w-auto"
              >
                Đổi ảnh đại diện
              </Button>
            </div>

            {/* Profile Fields */}
            <div className="flex flex-col gap-4">
              <Input
                label="Họ và tên"
                required
                maxLength={100}
                value={displayName}
                disabled={savingProfile}
                error={displayNameError}
                onChange={(event) => {
                  setDisplayName(event.target.value);
                  if (displayNameError) setDisplayNameError(undefined);
                }}
              />

              <Input
                label="Email"
                type="email"
                value={session?.email ?? "lan.nguyen@email.com"}
                disabled
                helper="Email đăng nhập được dùng để nhận thông báo và đặt lại mật khẩu."
              />
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-4 md:flex-row md:justify-end">
              {isProfileDirty ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="md"
                  disabled={savingProfile}
                  onClick={() => {
                    setDisplayName(savedDisplayName);
                    setDisplayNameError(undefined);
                  }}
                >
                  Hủy thay đổi
                </Button>
              ) : null}

              <Button
                type="submit"
                variant="primary"
                size="md"
                loading={savingProfile}
                disabled={!isProfileDirty && initialState !== "saving"}
                icon={<Check className="h-4 w-4" />}
                className="w-full md:w-auto"
              >
                {savingProfile ? "Đang lưu..." : "Lưu thay đổi"}
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      {/* =====================================================================
          TAB 2: BẢO MẬT (Đổi mật khẩu)
         ===================================================================== */}
      {activeTab === "security" ? (
        <Card className="p-4 md:p-6">
          <form
            onSubmit={(event) => {
              void handleChangePassword(event);
            }}
            noValidate
            className="flex flex-col gap-5"
          >
            <div>
              <h3 className="text-h3 text-slate-900">Đổi mật khẩu</h3>
              <p className="mt-0.5 text-body text-slate-600">
                Nên dùng mật khẩu mạnh có tối thiểu 8 ký tự, gồm cả chữ và số.
              </p>
            </div>

            <PasswordInput
              label="Mật khẩu hiện tại"
              required
              autoComplete="current-password"
              placeholder="Nhập mật khẩu hiện tại"
              value={currentPassword}
              disabled={savingPassword}
              error={currentPasswordError}
              onChange={(event) => {
                setCurrentPassword(event.target.value);
                if (currentPasswordError) setCurrentPasswordError(undefined);
              }}
            />

            <div className="flex flex-col gap-2">
              <PasswordInput
                label="Mật khẩu mới"
                required
                autoComplete="new-password"
                placeholder="Tối thiểu 8 ký tự"
                value={newPassword}
                disabled={savingPassword}
                error={newPasswordError}
                onChange={(event) => {
                  setNewPassword(event.target.value);
                  if (newPasswordError) setNewPasswordError(undefined);
                }}
              />
              <StrengthMeter password={newPassword} />
            </div>

            <PasswordInput
              label="Nhập lại mật khẩu mới"
              required
              autoComplete="new-password"
              placeholder="Nhập lại mật khẩu mới"
              value={confirmPassword}
              disabled={savingPassword}
              error={confirmPasswordError}
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                if (confirmPasswordError) setConfirmPasswordError(undefined);
              }}
            />

            <div className="flex justify-end border-t border-slate-200 pt-4">
              <Button
                type="submit"
                variant="primary"
                size="md"
                loading={savingPassword}
                className="w-full md:w-auto"
              >
                Cập nhật mật khẩu
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      {/* =====================================================================
          TAB 3: KHÔNG GIAN LÀM VIỆC & LƯỢT AI
         ===================================================================== */}
      {activeTab === "workspace" ? (
        <div className="flex flex-col gap-6">
          <Card className="p-4 md:p-6">
            <form
              onSubmit={(event) => {
                void handleSaveWorkspace(event);
              }}
              noValidate
              className="flex flex-col gap-5"
            >
              <div>
                <h3 className="text-h3 text-slate-900">
                  Thông tin không gian làm việc
                </h3>
                <p className="mt-0.5 text-body text-slate-600">
                  Tên cửa hàng hoặc thương hiệu của bạn trên AdStudio VN.
                </p>
              </div>

              <Input
                label="Tên không gian làm việc"
                required
                maxLength={100}
                value={workspaceName}
                disabled={savingWorkspace}
                error={workspaceNameError}
                onChange={(event) => {
                  setWorkspaceName(event.target.value);
                  if (workspaceNameError) setWorkspaceNameError(undefined);
                }}
              />

              <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-4 md:flex-row md:justify-end">
                {isWorkspaceDirty ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="md"
                    disabled={savingWorkspace}
                    onClick={() => {
                      setWorkspaceName(savedWorkspaceName);
                      setWorkspaceNameError(undefined);
                    }}
                  >
                    Hủy thay đổi
                  </Button>
                ) : null}

                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  loading={savingWorkspace}
                  disabled={!isWorkspaceDirty}
                  icon={<Check className="h-4 w-4" />}
                  className="w-full md:w-auto"
                >
                  Lưu thay đổi
                </Button>
              </div>
            </form>
          </Card>

          <Card className="flex flex-col gap-4 p-4 md:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles
                  className="h-5 w-5 text-primary-600"
                  aria-hidden="true"
                />
                <h3 className="text-h3 text-slate-900">Lượt tạo kịch bản AI</h3>
              </div>
              <Badge tone="info">Còn 3/3 lượt hôm nay</Badge>
            </div>

            <Progress value={100} />

            <p className="text-caption text-slate-500">
              Gói miễn phí cung cấp 3 lượt tạo 3 phương án kịch bản AI mỗi ngày.
              Lượt mới được làm mới tự động vào 00:00 mỗi ngày.
            </p>
          </Card>
        </div>
      ) : null}

      {/* D03: Xác nhận rời tab khi có thay đổi chưa lưu */}
      <ConfirmDialog
        open={pendingTab !== null}
        onClose={() => setPendingTab(null)}
        onConfirm={handleConfirmLeaveTab}
        title="Rời trang này?"
        description="Thay đổi bạn vừa nhập chưa được lưu và sẽ bị mất."
        confirmLabel="Rời trang"
        tone="danger"
      />

      {/* S15: Hộp thoại xác nhận Đăng xuất? */}
      <ConfirmDialog
        open={logoutDialogOpen}
        onClose={() => setLogoutDialogOpen(false)}
        onConfirm={() => {
          void handleConfirmLogout();
        }}
        title="Đăng xuất?"
        description="Bạn sẽ cần đăng nhập lại để tiếp tục quản lý sản phẩm và video."
        confirmLabel="Đăng xuất"
        tone="danger"
      />
    </div>
  );
}
