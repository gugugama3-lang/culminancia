import { describe, expect, it } from "vitest";
import { brasiliaTime, brasiliaEventDate } from "./time";

describe("Horário de Brasília", () => {
  it("converts the clock and sync timestamp from UTC to UTC-3", () => {
    expect(brasiliaTime(new Date("2026-12-01T18:30:45Z"))).toBe("15:30:45");
  });
  it("converts event dates including the previous day at midnight", () => {
    expect(brasiliaEventDate("2026-12-01T01:15:00Z")).toBe("30/11, 22:15 BRT");
  });
});