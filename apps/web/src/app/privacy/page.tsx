import { ArrowLeft } from "lucide-react";
import { Card, LinkButton } from "@/components/ui";

export default function PrivacyPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-6 px-4 py-10 md:px-6">
      <div>
        <LinkButton
          href="/"
          variant="ghost"
          size="sm"
          icon={<ArrowLeft className="h-4 w-4" />}
        >
          Về trang chủ
        </LinkButton>
      </div>

      <Card className="flex flex-col gap-4 p-6 md:p-8">
        <h1 className="text-h1 text-slate-900">Chính sách bảo mật</h1>
        <p className="text-caption text-slate-500">
          Cập nhật lần cuối: 30/12/2026
        </p>

        <div className="space-y-4 text-body text-slate-600">
          <p>
            AdStudio VN thu thập email đăng nhập, tên không gian làm việc, thông
            tin sản phẩm và hình ảnh bạn tải lên chỉ nhằm mục đích tạo kịch bản
            và dựng video quảng cáo cho cửa hàng của bạn.
          </p>
          <p>
            Dữ liệu của từng cửa hàng được tách biệt theo không gian làm việc
            riêng và không chia sẻ cho bên thứ ba ngoài các dịch vụ xử lý giọng
            đọc và tạo văn bản AI cần thiết để hoàn thành video của bạn.
          </p>
          <p>
            Bạn có thể xóa sản phẩm, hình ảnh hoặc yêu cầu xóa tài khoản bất cứ
            lúc nào trong mục Cài đặt tài khoản.
          </p>
        </div>
      </Card>
    </main>
  );
}
