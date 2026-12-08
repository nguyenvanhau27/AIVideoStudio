// Chạy thử luồng dựng video không cần Redis, không gọi mạng: npm run demo
import { execFile } from "node:child_process";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { FakeScriptProvider, FakeTtsProvider } from "@avs/ai-providers";
import { loadEnv, storageDir } from "./env";
import { runVideoPipeline } from "./pipeline";

const run = promisify(execFile);

async function main() {
  loadEnv();
  const dir = storageDir();
  await mkdir(path.join(dir, "images"), { recursive: true });
  const colors = ["0x2563eb", "0xdc2626", "0x16a34a"];
  const images: string[] = [];
  for (const [i, c] of colors.entries()) {
    const rel = `images/demo-${i}.png`;
    await run("ffmpeg", ["-y", "-f", "lavfi", "-i", `color=c=${c}:s=1200x1200`, "-frames:v", "1", path.join(dir, rel)]);
    images.push(rel);
  }
  const [script] = await new FakeScriptProvider().generateScripts({
    name: "Bình giữ nhiệt",
    offer: "Giảm 20% hôm nay",
    facts: ["Giữ nóng 12 giờ", "Thép không gỉ", "Nắp chống tràn"],
  });
  const res = await runVideoPipeline(
    { v: 1, idempotencyKey: `demo-${Date.now()}`, workspaceId: "demo", productId: "demo", script, imagePaths: images },
    { tts: new FakeTtsProvider(), storageDir: dir, onProgress: (p) => console.log(`tiến độ ${p}%`) },
  );
  console.log("Video:", path.join(dir, res.outputPath), `(${res.durationSec}s)`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
