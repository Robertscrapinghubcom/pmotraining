import { describe, expect, it } from "vitest";
import { cn } from "./cn";

describe("cn", () => {
  it("joins truthy parts with a single space", () => {
    expect(cn("a", "b", "c")).toBe("a b c");
  });

  it("drops false, null and undefined", () => {
    expect(cn("a", false, null, undefined, "b")).toBe("a b");
  });

  it("returns an empty string when nothing is truthy", () => {
    expect(cn(false, undefined)).toBe("");
  });

  it("does NOT de-duplicate conflicting classes (documented gotcha)", () => {
    expect(cn("border-neutral-200", "border-error-600")).toBe(
      "border-neutral-200 border-error-600",
    );
  });
});
