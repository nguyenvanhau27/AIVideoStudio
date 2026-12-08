import path from "node:path";

/** Nạp file .env ở thư mục gốc repo (nếu có). */
export function loadEnv() {
  try {
    process.loadEnvFile(path.resolve(__dirname, "../../../.env"));
  } catch {
    // Không có .env thì dùng biến môi trường hiện có.
  }
}

export function storageDir(): string {
  // Tính theo thư mục gốc repo, không phụ thuộc nơi chạy lệnh.
  return path.resolve(path.resolve(__dirname, "../../.."), process.env.STORAGE_DIR ?? "./storage");
}
