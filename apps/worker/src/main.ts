import { createTtsProvider } from "@avs/ai-providers";
import { VIDEO_QUEUE, redisConnection } from "@avs/jobs";
import { Worker } from "bullmq";
import { pino } from "pino";
import { loadEnv, storageDir } from "./env";
import { runVideoPipeline } from "./pipeline";

loadEnv();
const log = pino({ name: "worker" });
const tts = createTtsProvider(process.env);

const worker = new Worker(
  VIDEO_QUEUE,
  async (job) => {
    log.info({ jobId: job.id }, "bắt đầu dựng video");
    return runVideoPipeline(job.data, {
      tts,
      storageDir: storageDir(),
      onProgress: (p) => job.updateProgress(p),
    });
  },
  // Dựng video rất nặng CPU: giữ 1 job mỗi lần trong giai đoạn đầu.
  { connection: redisConnection(process.env.REDIS_URL ?? "redis://localhost:6379"), concurrency: 1 },
);

worker.on("completed", (job) => log.info({ jobId: job.id }, "xong"));
worker.on("failed", (job, err) => log.error({ jobId: job?.id, err: err.message }, "lỗi"));

// Tắt êm: ngừng nhận job mới và chờ job đang chạy.
for (const sig of ["SIGINT", "SIGTERM"] as const) {
  process.on(sig, async () => {
    log.info("đang tắt worker...");
    await worker.close();
    process.exit(0);
  });
}
log.info("worker đang chờ job...");
