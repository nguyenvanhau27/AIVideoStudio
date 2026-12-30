import { ArrowLeft } from "lucide-react";
import { Card, LinkButton } from "@/components/ui";

export default function TermsPage() {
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
        <h1 className="text-h1 text-slate-900">Điều khoản sử dụng</h1>
        <p className="text-caption text-slate-500">
          Cập nhật lần cuối: 30/12/2026
        </p>

        <div className="space-y-4 text-body text-slate-600">
          <p>
            AdStudio VN hỗ trợ người bán hàng tại Việt Nam tạo kịch bản và dựng
            video quảng cáo dọc 9:16 từ hình ảnh và thông tin sản phẩm do chính
            người dùng cung cấp.
          </p>
          <p>
            Bạn cam kết hình ảnh và thông tin sản phẩm tải lên thuộc quyền sở
            hữu hợp pháp của bạn và không vi phạm quy định quảng cáo của pháp
            luật Việt Nam cũng như chính sách của các nền tảng mạng xã hội.
          </p>
          <p>
            Mọi video xuất bản từ hệ thống đều được gắn nhãn minh bạch nội dung
            do AI hỗ trợ tạo. Bạn có trách nhiệm kiểm tra và duyệt nội dung
            trước khi đăng tải công khai.
          </p>
        </div>
      </Card>
    </main>
  );
}
