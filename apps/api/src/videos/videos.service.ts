import { Injectable, OnModuleDestroy, ServiceUnavailableException } from "@nestjs/common";
import { createHash } from "node:crypto";
import { VIDEO_QUEUE, redisConnection, type VideoJobPayload } from "@avs/jobs";
import { Queue } from "bullmq";

@Injectable()
export class VideosService implements OnModuleDestroy {
  private queue?: Queue;

  private getQueue(): Queue {
    this.queue ??= new Queue(VIDEO_QUEUE, {
      // Báo lỗi nhanh nếu Redis chưa chạy, thay vì treo request.
      connection: { ...redisConnection(process.env.REDIS_URL ?? "redis://localhost:6379"), maxRetriesPerRequest: 1 },
    });
    return this.queue;
  }

  /** Cùng workspace + sản phẩm + kịch bản + ảnh thì ra cùng khóa, nên bấm nhiều lần chỉ tạo một job. */
  static idempotencyKey(p: Omit<VideoJobPayload, "v" | "idempotencyKey">): string {
    const hash = createHash("sha1").update(JSON.stringify([p.workspaceId, p.productId, p.script, p.imagePaths])).digest("hex");
    return `vid-${hash}`;
  }

  async enqueue(input: Omit<VideoJobPayload, "v" | "idempotencyKey">) {
    const idempotencyKey = VideosService.idempotencyKey(input);
    const payload: VideoJobPayload = { v: 1, idempotencyKey, ...input };
    try {
      await this.getQueue().add("render", payload, {
        jobId: idempotencyKey,
        attempts: 2,
        backoff: { type: "exponential", delay: 5000 },
        removeOnComplete: { age: 3600 },
      });
    } catch {
      throw new ServiceUnavailableException("Chưa kết nối được Redis. Chạy: npm run infra:up");
    }
    return { id: idempotencyKey };
  }

  async status(id: string) {
    let job;
    try {
      job = await this.getQueue().getJob(id);
    } catch {
      throw new ServiceUnavailableException("Chưa kết nối được Redis. Chạy: npm run infra:up");
    }
    if (!job) return undefined;
    return {
      id,
      state: await job.getState(),
      progress: job.progress,
      result: job.returnvalue ?? null,
      failedReason: job.failedReason ?? null,
      workspaceId: (job.data as VideoJobPayload).workspaceId,
    };
  }

  async onModuleDestroy() {
    await this.queue?.close();
  }
}
