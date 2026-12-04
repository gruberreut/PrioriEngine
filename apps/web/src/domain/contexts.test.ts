import { describe, it, expect } from "vitest";
import { isContextNameTaken, nextSlideIndex } from "./contexts";

const contexts = [
  { id: "a", name: "Garden", slideIndex: 0 },
  { id: "b", name: "Work", slideIndex: 1 },
];

describe("isContextNameTaken", () => {
  it("returns the context with that name", () => {
    expect(isContextNameTaken("Work", contexts)).toEqual(contexts[1]);
  });

  it("trims the name before comparing", () => {
    expect(isContextNameTaken("  Garden ", contexts)).toEqual(contexts[0]);
  });

  it("compares exactly, as the server's unique constraint does", () => {
    expect(isContextNameTaken("garden", contexts)).toBeUndefined();
  });

  it("returns undefined for a new name", () => {
    expect(isContextNameTaken("Errands", contexts)).toBeUndefined();
  });
});

describe("nextSlideIndex", () => {
  it("starts at 0 with no contexts", () => {
    expect(nextSlideIndex([])).toBe(0);
  });

  it("is one past the highest index, not the count", () => {
    expect(nextSlideIndex([contexts[0], { ...contexts[1], slideIndex: 4 }])).toBe(5);
  });

  it("wraps back to 0 after 7", () => {
    expect(nextSlideIndex([{ ...contexts[0], slideIndex: 7 }])).toBe(0);
  });
});
