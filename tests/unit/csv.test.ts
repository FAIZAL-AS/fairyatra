import { describe, expect, it } from "vitest";
import { parseCsv } from "../../src/lib/csv";

describe("CSV parsing", () => {
  it("handles quoted commas, line endings and escaped quotes", () => {
    expect(parseCsv('name,details\r\n"A fare","Includes, tolls"\r\n"Say ""hello""",ok')).toEqual([
      ["name", "details"], ["A fare", "Includes, tolls"], ['Say "hello"', "ok"],
    ]);
  });

  it("rejects unclosed quoted fields", () => {
    expect(() => parseCsv('name,details\n"unfinished')).toThrow("unclosed quoted field");
  });
});
