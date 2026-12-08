import { describe, expect, it } from "vitest";
import { ProductInputSchema, ScriptSchema } from "./index";

describe("domain schemas", () => {
  it("điền mặc định facts và cắt khoảng trắng", () => {
    const p = ProductInputSchema.parse({ name: "  Áo thun  " });
    expect(p.name).toBe("Áo thun");
    expect(p.facts).toEqual([]);
  });

  it("từ chối giá âm hoặc không phải số nguyên", () => {
    expect(ProductInputSchema.safeParse({ name: "A", price: -1 }).success).toBe(false);
    expect(ProductInputSchema.safeParse({ name: "A", price: 1.5 }).success).toBe(false);
  });

  it("kịch bản cần ít nhất 1 cảnh", () => {
    expect(ScriptSchema.safeParse({ title: "x", scenes: [] }).success).toBe(false);
  });
});
