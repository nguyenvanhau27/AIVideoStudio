import { ScriptListSchema } from "@avs/domain";
import { describe, expect, it } from "vitest";
import { FakeScriptProvider, estimateSpeechSeconds } from "./index";

describe("ai-providers", () => {
  it("bộ giả lập trả 3 kịch bản hợp lệ và chỉ dùng thông tin đã nhập", async () => {
    const scripts = await new FakeScriptProvider().generateScripts({ name: "Bình giữ nhiệt", offer: "Giảm 20%", facts: ["Giữ nóng 12 giờ"] });
    expect(() => ScriptListSchema.parse(scripts)).not.toThrow();
    expect(scripts).toHaveLength(3);
    const text = JSON.stringify(scripts);
    expect(text).toContain("Giữ nóng 12 giờ");
    expect(text).toContain("Giảm 20%");
  });

  it("thời lượng đọc tối thiểu 1,5 giây", () => {
    expect(estimateSpeechSeconds("Hi")).toBe(1.5);
  });
});
