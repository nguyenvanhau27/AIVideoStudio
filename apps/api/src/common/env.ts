import path from "node:path";

export function loadEnv() {
  try {
    process.loadEnvFile(path.resolve(__dirname, "../../../../.env"));
  } catch {
    // Không có .env thì dùng biến môi trường hiện có.
  }
}
