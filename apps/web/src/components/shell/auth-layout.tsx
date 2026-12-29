import type { ReactNode } from "react";
import Link from "next/link";
import { Check, Play } from "lucide-react";
const HIGHLIGHTS = [
  "Kịch bản tiếng Việt do AI viết",
  "Video dọc 9:16, dài 15 đến 30 giây",
  "Duyệt xong là tải về, đăng lên TikTok, Reels, Shorts",
];

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50 md:grid md:grid-cols-2">
      <aside className="hidden flex-col justify-between bg-primary-600 p-12 text-white md:flex">
        <Link
          href="/"
          aria-label="Về trang chủ AdStudio VN"
          className="inline-flex min-h-11 items-center gap-3 rounded-lg px-2 py-1 hover:opacity-90"
        >
          <div className="flex items-center gap-3">
            <span
              className="flex h-9 w-9 items-center justify-center rounded-md bg-white/15"
              aria-hidden="true"
            >
              <Play className="h-4 w-4 fill-current" />
            </span>
            <span className="text-h3">AdStudio VN</span>
          </div>
        </Link>
        <div className="max-w-md space-y-6">
          <h2 className="text-display">
            Biến ảnh sản phẩm thành video quảng cáo trong vài phút
          </h2>
          <p className="text-body-lg text-white/85">
            Tự viết kịch bản tiếng Việt, tự dựng video dọc 9:16. Bạn chỉ cần
            duyệt và tải về.
          </p>
          <ul className="space-y-3 pt-2">
            {HIGHLIGHTS.map((item) => (
              <li key={item} className="flex items-center gap-3 text-body">
                <span
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/15"
                  aria-hidden="true"
                >
                  <Check className="h-3.5 w-3.5" />
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="text-caption text-white/70">AdStudio VN</div>
      </aside>

      <main className="flex min-h-screen items-center justify-center p-4 md:p-8">
        {children}
      </main>
    </div>
  );
}
