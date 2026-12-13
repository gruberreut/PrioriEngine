import { describe, it, expect } from "vitest";
import { isContextNameTaken } from "./contexts";

const contexts = [
  { id: "a", name: "Garden", creationOrder: 0 },
  { id: "b", name: "Work", creationOrder: 1 },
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
