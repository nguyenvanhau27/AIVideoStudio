"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";
import { ProductInputSchema, toFieldErrors } from "@avs/domain";
import {
  Breadcrumb,
  Button,
  Card,
  ConfirmDialog,
  Input,
  Textarea,
} from "@/components/ui";
import { useAppToasts } from "@/lib/app-toasts";
import { dataClient } from "@/lib/data-client";

export type NewProductInitialState = "default" | "filled" | "error" | "saving";

const FILLED_SAMPLE = {
  name: "Áo thun cotton nam form rộng",
  price: "189000",
  offer: "Giảm 15% cho đơn từ 2 sản phẩm trong hôm nay.",
  facts: [
    "Chất liệu 100% cotton 2 chiều dày dặn, thấm hút mồ hôi.",
    "Form rộng thoải mái, giữ dáng tốt sau nhiều lần giặt.",
    "Đủ 4 size M, L, XL, XXL và 5 màu cơ bản.",
  ],
};

function parsePriceValue(raw: string): number | undefined {
  const digitsOnly = raw.replace(/\D/g, "");
  if (!digitsOnly) return undefined;
  return Number(digitsOnly);
}

export function NewProductView({
  initialState = "default",
}: {
  initialState?: NewProductInitialState;
}) {
  const router = useRouter();
  const toasts = useAppToasts();
  const submitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [name, setName] = useState(() =>
    initialState === "filled" || initialState === "saving"
      ? FILLED_SAMPLE.name
      : "",
  );
  const [price, setPrice] = useState(() => {
    if (initialState === "filled" || initialState === "saving") {
      return FILLED_SAMPLE.price;
    }
    if (initialState === "error") return "-50000";
    return "";
  });
  const [offer, setOffer] = useState(() =>
    initialState === "filled" || initialState === "saving"
      ? FILLED_SAMPLE.offer
      : "",
  );
  const [facts, setFacts] = useState<string[]>(() =>
    initialState === "filled" || initialState === "saving"
      ? [...FILLED_SAMPLE.facts]
      : ["", ""],
  );

  const [nameError, setNameError] = useState<string | undefined>(() =>
    initialState === "error" ? "Vui lòng nhập tên sản phẩm." : undefined,
  );
  const [priceError, setPriceError] = useState<string | undefined>(() =>
    initialState === "error" ? "Giá bán không được âm." : undefined,
  );
  const [offerError, setOfferError] = useState<string | undefined>(undefined);

  const [saving, setSaving] = useState(initialState === "saving");
  const [leaveDialogOpen, setLeaveDialogOpen] = useState(false);

  useEffect(() => {
    return () => {
      if (submitTimerRef.current) {
        clearTimeout(submitTimerRef.current);
      }
    };
  }, []);

  const isDirty =
    name.trim().length > 0 ||
    price.trim().length > 0 ||
    offer.trim().length > 0 ||
    facts.some((item) => item.trim().length > 0);

  function handleFactChange(index: number, value: string) {
    setFacts((prev) => prev.map((item, idx) => (idx === index ? value : item)));
  }

  function handleAddFact() {
    setFacts((prev) => [...prev, ""]);
  }

  function handleRemoveFact(index: number) {
    setFacts((prev) => {
      if (prev.length <= 1) return [""];
      return prev.filter((_, idx) => idx !== index);
    });
  }

  function handleCancelClick() {
    if (isDirty) {
      setLeaveDialogOpen(true);
      return;
    }
    router.push("/products");
  }

  function validateForm(): boolean {
    const trimmedPrice = price.trim();
    let numericPrice: number | undefined;

    if (trimmedPrice) {
      if (!/^-?\d+$/.test(trimmedPrice)) {
        setPriceError("Giá bán phải là số nguyên.");
        if (!name.trim()) {
          setNameError("Vui lòng nhập tên sản phẩm.");
        }
        return false;
      }
      numericPrice = Number(trimmedPrice);
    }

    const cleanedFacts = facts.map((f) => f.trim()).filter(Boolean);
    const result = ProductInputSchema.safeParse({
      name,
      price: numericPrice,
      offer: offer.trim() ? offer : undefined,
      facts: cleanedFacts,
    });

    if (!result.success) {
      const errors = toFieldErrors(result.error);
      setNameError(errors.name);
      setPriceError(errors.price);
      setOfferError(errors.offer);
      return false;
    }

    setNameError(undefined);
    setPriceError(undefined);
    setOfferError(undefined);
    return true;
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    if (!validateForm()) return;

    const cleanedFacts = facts.map((f) => f.trim()).filter(Boolean);
    const numericPrice = parsePriceValue(price);

    setSaving(true);
    submitTimerRef.current = setTimeout(() => {
      void dataClient
        .createProduct({
          name: name.trim(),
          priceVnd: numericPrice,
          offer: offer.trim() || undefined,
          facts: cleanedFacts,
        })
        .then((created) => {
          setSaving(false);
          toasts.saved(`Đã tạo sản phẩm "${created.name}".`);
          router.push(`/products/${created.id}`);
        })
        .catch(() => {
          setSaving(false);
          toasts.networkError(() => {
            // Cho phép bấm Lưu lại
          });
        });
    }, 500);
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Breadcrumb
          items={[
            { label: "Sản phẩm", href: "/products" },
            { label: "Thêm sản phẩm" },
          ]}
        />
        <h2 className="text-h1 text-slate-900">Thêm sản phẩm mới</h2>
        <p className="text-body text-slate-600">
          Điền thông tin chính xác về sản phẩm. AI chỉ sử dụng thông tin bạn
          cung cấp ở đây.
        </p>
      </div>

      <Card className="p-4 md:p-6">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="flex flex-col gap-5"
        >
          <Input
            label="Tên sản phẩm"
            required
            name="name"
            placeholder="Ví dụ: Áo thun cotton nam form rộng"
            value={name}
            disabled={saving}
            error={nameError}
            onChange={(event) => {
              setName(event.target.value);
              if (nameError) setNameError(undefined);
            }}
          />

          <Input
            label="Giá bán (VNĐ)"
            name="price"
            inputMode="numeric"
            placeholder="189000"
            helper="Để trống nếu không muốn nêu giá trong video."
            value={price}
            disabled={saving}
            error={priceError}
            onChange={(event) => {
              setPrice(event.target.value);
              if (priceError) setPriceError(undefined);
            }}
          />

          <Textarea
            label="Ưu đãi hoặc khuyến mãi"
            name="offer"
            rows={2}
            maxLength={300}
            placeholder="Ví dụ: Giảm 15% cho đơn từ 2 sản phẩm trong hôm nay."
            value={offer}
            disabled={saving}
            error={offerError}
            onChange={(event) => {
              setOffer(event.target.value);
              if (offerError) setOfferError(undefined);
            }}
          />

          {/* Đặc điểm nổi bật */}
          <div className="flex flex-col gap-3">
            <div>
              <span className="text-label text-slate-900">
                Đặc điểm nổi bật
              </span>
              <p className="mt-0.5 text-caption text-slate-500">
                Mỗi dòng là một điểm bán hàng cụ thể, như chất liệu, kích
                thước hoặc bảo hành.
              </p>
            </div>

            <div className="flex flex-col gap-3">
              {facts.map((fact, index) => (
                <div key={index} className="flex items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <Input
                      aria-label={`Đặc điểm nổi bật ${index + 1}`}
                      placeholder={
                        index === 0
                          ? "Ví dụ: Chất liệu 100% cotton 2 chiều dày dặn."
                          : "Ví dụ: Đủ 4 size M, L, XL, XXL."
                      }
                      value={fact}
                      disabled={saving}
                      onChange={(event) =>
                        handleFactChange(index, event.target.value)
                      }
                    />
                  </div>

                  <button
                    type="button"
                    disabled={saving}
                    aria-label={`Xóa đặc điểm ${index + 1}`}
                    onClick={() => handleRemoveFact(index)}
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 cursor-pointer md:h-10 md:w-10"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>

            <div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={saving || facts.length >= 20}
                icon={<Plus className="h-4 w-4" />}
                onClick={handleAddFact}
              >
                Thêm đặc điểm
              </Button>
            </div>
          </div>

          {/* Form Actions */}
          <div className="mt-2 flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 md:flex-row md:justify-end">
            <Button
              type="button"
              variant="ghost"
              size="md"
              disabled={saving}
              onClick={handleCancelClick}
              className="w-full md:w-auto"
            >
              Hủy
            </Button>

            <Button
              type="submit"
              variant="primary"
              size="md"
              loading={saving}
              className="w-full md:w-auto"
            >
              {saving ? "Đang lưu..." : "Lưu và tiếp tục"}
            </Button>
          </div>
        </form>
      </Card>

      {/* D03 Leave Confirmation Dialog */}
      <ConfirmDialog
        open={leaveDialogOpen}
        onClose={() => setLeaveDialogOpen(false)}
        onConfirm={() => {
          setLeaveDialogOpen(false);
          router.push("/products");
        }}
        title="Rời trang này?"
        description="Thông tin bạn vừa nhập sẽ không được lưu."
        confirmLabel="Rời trang"
        tone="danger"
      />
    </div>
  );
}
