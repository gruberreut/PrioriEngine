import { describe, expect, it } from "vitest";
import { isPositiveNumber, isUuid, nonEmptyTrimmed, parseJsonObject } from "../../src/lib/validation.js";

describe("parseJsonObject", () => {
  it("returns the parsed object", () => {
    expect(parseJsonObject('{"name":"Home","n":1}')).toEqual({ name: "Home", n: 1 });
  });

  it("accepts an empty object", () => {
    expect(parseJsonObject("{}")).toEqual({});
  });

  it.each([
    ["invalid JSON", "{not json"],
    ["an empty body", ""],
    ["an array", "[]"],
    ["null", "null"],
    ["a string", '"text"'],
    ["a number", "42"],
  ])("returns null for %s", (_label, raw) => {
    expect(parseJsonObject(raw)).toBeNull();
  });
});

describe("isUuid", () => {
  it.each([
    ["lowercase", "5c9d3b1a-1111-2222-3333-444455556666"],
    ["uppercase", "5C9D3B1A-AAAA-BBBB-CCCC-DDDDEEEEFFFF"],
  ])("accepts a %s UUID", (_label, value) => {
    expect(isUuid(value)).toBe(true);
  });

  it.each([
    ["a non-UUID string", "not-a-uuid"],
    ["a UUID without hyphens", "5c9d3b1a111122223333444455556666"],
    ["a UUID with extra characters", " 5c9d3b1a-1111-2222-3333-444455556666"],
    ["a non-hex character", "5c9d3b1a-1111-2222-3333-44445555666g"],
    ["a number", 7],
    ["undefined", undefined],
    ["null", null],
  ])("rejects %s", (_label, value) => {
    expect(isUuid(value)).toBe(false);
  });
});

describe("nonEmptyTrimmed", () => {
  it("returns the string trimmed", () => {
    expect(nonEmptyTrimmed("  Home  ")).toBe("Home");
  });

  it("keeps inner whitespace", () => {
    expect(nonEmptyTrimmed(" Deep Work ")).toBe("Deep Work");
  });

  it.each([
    ["an empty string", ""],
    ["whitespace only", " \t\n "],
    ["a number", 42],
    ["undefined", undefined],
    ["null", null],
  ])("returns null for %s", (_label, value) => {
    expect(nonEmptyTrimmed(value)).toBeNull();
  });
});

describe("isPositiveNumber", () => {
  it.each([1, 0.5, 60])("accepts %s", (value) => {
    expect(isPositiveNumber(value)).toBe(true);
  });

  it.each([0, -1, NaN, Infinity, "30", null, undefined])("rejects %s", (value) => {
    expect(isPositiveNumber(value)).toBe(false);
  });
});
