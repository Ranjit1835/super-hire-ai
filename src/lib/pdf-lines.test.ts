import { describe, expect, it } from "vitest";
import { itemsToText } from "./pdf-lines";

const at = (str: string, y: number, hasEOL = false) => ({ str, hasEOL, transform: [1, 0, 0, 1, 0, y] });

describe("itemsToText", () => {
  it("starts a new line when the baseline moves", () => {
    const text = itemsToText([at("Experience", 700), at("- Worked on APIs", 680), at("- Fixed bugs", 665)]);
    expect(text.split("\n")).toEqual(["Experience", "- Worked on APIs", "- Fixed bugs"]);
  });

  it("joins items on the same baseline and honours hasEOL", () => {
    const text = itemsToText([at("Java,", 500), at("Spring Boot", 500, true), at("Next", 500)]);
    expect(text).toBe("Java, Spring Boot\nNext");
  });

  it("skips items without text", () => {
    expect(itemsToText([{ transform: [1, 0, 0, 1, 0, 10] }, at("Hi", 10)])).toBe("Hi");
  });
});
