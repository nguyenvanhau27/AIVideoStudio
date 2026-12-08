
# AI Video Studio

Web app: người bán tải ảnh sản phẩm, AI viết kịch bản tiếng Việt, hệ thống tự dựng video dọc 9:16 (15–30 giây). Toàn bộ stack miễn phí khi phát triển.

## Tech stack (đã chốt)
TypeScript, Node.js 24 LTS, Next.js 16 + Tailwind, NestJS, PostgreSQL + Drizzle (Docker), BullMQ + Redis (Docker), FFmpeg (và Remotion ở giai đoạn sau), Gemini free tier (kịch bản), Google TTS (giọng đọc), Vitest.

## Cấu trúc
- `apps/web` giao diện Next.js
- `apps/api` NestJS: nhận yêu cầu, đưa job vào hàng đợi
- `apps/worker` xử lý nặng: giọng đọc + dựng video
- `packages/domain` kiểu dữ liệu và schema zod dùng chung
- `packages/jobs` hợp đồng job (queue, payload)
- `packages/ai-providers` Gemini/TTS và bản giả lập
- `packages/video-templates` dựng video bằng FFmpeg
- `packages/db` schema Drizzle và migration

## Chạy thử
```bash
cp .env.example .env
npm install
npm run build:packages
npm run demo          # dựng video mẫu, không cần Redis/mạng (cần ffmpeg)
npm test
```
Chạy đủ hệ thống: `npm run infra:up`, rồi 3 terminal: `npm run dev:api`, `npm run dev:worker`, `npm run dev:web`.

## Trạng thái
API đang lưu sản phẩm trong bộ nhớ (giai đoạn 3 chuyển sang PostgreSQL). Chưa có đăng nhập (giai đoạn 2). Gemini và Google TTS: chưa chạy thử với khóa thật.

## Đã kiểm chứng
Build toàn bộ (packages, api, worker, web), 14 test pass (gồm dựng video thật bằng FFmpeg), luồng web -> API -> Redis -> worker -> mp4 chạy thật với Redis cục bộ, sinh migration Drizzle.
Chưa kiểm chứng: Gemini với khóa thật, Google TTS (còn là khung), Better Auth, Remotion, kết nối PostgreSQL thật (cần Docker).


