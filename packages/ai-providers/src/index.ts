import { execFile } from "node:child_process";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { ProductInput, Script, ScriptListSchema } from "@avs/domain";

const run = promisify(execFile);

/** Lớp adapter: đổi nhà cung cấp chỉ cần viết lớp mới, không sửa nghiệp vụ. */
export interface ScriptProvider {
  generateScripts(product: ProductInput): Promise<Script[]>;
}

export interface TtsProvider {
  /** Đọc văn bản, lưu file âm thanh, trả về thời lượng (giây). */
  synthesize(text: string, outPath: string): Promise<{ path: string; durationSec: number }>;
}

/* ---------- Bộ giả lập: không gọi mạng, dùng để học và test ---------- */

export class FakeScriptProvider implements ScriptProvider {
  async generateScripts(product: ProductInput): Promise<Script[]> {
    const facts = product.facts.length > 0 ? product.facts : ["Chất lượng tốt"];
    const offer = product.offer ?? "Liên hệ để biết ưu đãi";
    const make = (title: string, opener: string): Script => ({
      title,
      scenes: [
        { index: 0, narration: opener, onScreenText: product.name },
        ...facts.slice(0, 3).map((f, i) => ({ index: i + 1, narration: f })),
        { index: Math.min(facts.length, 3) + 1, narration: `${offer}. Đặt ngay hôm nay!`, onScreenText: offer },
      ],
    });
    return [
      make("Nêu vấn đề", `Bạn đang tìm ${product.name}?`),
      make("Đánh giá nhanh", `Mình vừa thử ${product.name}.`),
      make("Ưu đãi", `Ưu đãi hôm nay cho ${product.name}!`),
    ];
  }
}

/** Ước lượng ~14 ký tự mỗi giây cho tiếng Việt đọc vừa phải (giả định, cần đo lại với giọng thật). */
export function estimateSpeechSeconds(text: string): number {
  return Math.max(1.5, Math.round((text.length / 14) * 10) / 10);
}

export class FakeTtsProvider implements TtsProvider {
  async synthesize(text: string, outPath: string) {
    const durationSec = estimateSpeechSeconds(text);
    await mkdir(path.dirname(outPath), { recursive: true });
    await run("ffmpeg", ["-y", "-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo", "-t", String(durationSec), outPath]);
    return { path: outPath, durationSec };
  }
}

/* ---------- Gemini: viết theo mẫu REST, CHƯA thử với khóa thật ---------- */

export class GeminiScriptProvider implements ScriptProvider {
  constructor(private readonly apiKey: string, private readonly model = "gemini-3.1-flash-lite") {}

  async generateScripts(product: ProductInput): Promise<Script[]> {
    const prompt = [
      "Bạn viết kịch bản video quảng cáo dọc 15-30 giây bằng tiếng Việt.",
      "Chỉ được dùng các thông tin trong dữ liệu sản phẩm bên dưới, không bịa tính năng, giá hay ưu đãi.",
      "Trả về JSON: mảng 3 kịch bản, mỗi kịch bản { title, scenes: [{ index, narration, onScreenText? }] }, 4-6 cảnh.",
      `Dữ liệu sản phẩm: ${JSON.stringify(product)}`,
    ].join("\n");

    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": this.apiKey },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json" },
      }),
    });
    if (!res.ok) throw new Error(`Gemini lỗi ${res.status}: ${(await res.text()).slice(0, 300)}`);

    const data = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error("Gemini không trả về nội dung");
    // Luôn kiểm tra đầu ra của AI trước khi dùng.
    return ScriptListSchema.parse(JSON.parse(text));
  }
}

/* ---------- Google TTS: bài tập giai đoạn 4 (S12) ---------- */

export class GoogleTtsProvider implements TtsProvider {
  async synthesize(_text: string, _outPath: string): Promise<{ path: string; durationSec: number }> {
    throw new Error("Chưa cài đặt GoogleTtsProvider. Làm ở bước S12 trong tab Roadmap học.");
  }
}

export function createScriptProvider(env: NodeJS.ProcessEnv): ScriptProvider {
  return env.GEMINI_API_KEY ? new GeminiScriptProvider(env.GEMINI_API_KEY, env.GEMINI_MODEL || undefined) : new FakeScriptProvider();
}

export function createTtsProvider(_env: NodeJS.ProcessEnv): TtsProvider {
  return new FakeTtsProvider();
}
