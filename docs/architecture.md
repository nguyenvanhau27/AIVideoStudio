# Kiến trúc
Web -> API (chỉ nhận yêu cầu) -> Redis queue -> Worker (TTS + FFmpeg) -> thư mục storage.
Nguyên tắc: mọi bảng có workspace_id; job có idempotency key và payload có phiên bản; provider AI thay được; đầu ra AI kiểm bằng zod.
