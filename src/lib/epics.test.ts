import { describe, expect, it } from "vitest";
import type { JiraEpic } from "@/lib/jira";
import { daysSince, formatAge, groupByAssignee, isStale } from "./epics";

const NOW = new Date("2026-08-12T12:00:00.000Z");

function epic(overrides: Partial<JiraEpic> = {}): JiraEpic {
  return {
    id: "1",
    key: "DOD-1",
    url: "https://zyte.atlassian.net/browse/DOD-1",
    summary: "Something",
    status: "In Progress",
    assignee: "Samanta Amaral",
    priority: null,
    updated: "2026-08-11T09:00:00.000Z",
    created: "2026-01-01T09:00:00.000Z",
    ...overrides,
  };
}

describe("daysSince", () => {
  it("counts whole elapsed days", () => {
    expect(daysSince("2026-08-09T12:00:00.000Z", NOW)).toBe(3);
  });

  it("returns null for missing or unparseable input", () => {
    expect(daysSince(null, NOW)).toBeNull();
    expect(daysSince("not-a-date", NOW)).toBeNull();
  });
});

describe("isStale", () => {
  it("flags epics untouched for longer than the threshold", () => {
    expect(isStale(epic({ updated: "2026-07-10T12:00:00.000Z" }), NOW)).toBe(true);
  });

  it("leaves recently updated epics alone", () => {
    expect(isStale(epic({ updated: "2026-08-11T12:00:00.000Z" }), NOW)).toBe(false);
  });

  it("is inclusive at exactly the threshold", () => {
    // 21 days before NOW
    expect(isStale(epic({ updated: "2026-07-22T12:00:00.000Z" }), NOW)).toBe(true);
  });

  it("never flags an epic with no updated timestamp", () => {
    expect(isStale(epic({ updated: null }), NOW)).toBe(false);
  });
});

describe("formatAge", () => {
  it("renders recent ages relatively", () => {
    expect(formatAge("2026-08-12T01:00:00.000Z", NOW)).toBe("today");
    expect(formatAge("2026-08-11T09:00:00.000Z", NOW)).toBe("1d ago");
    expect(formatAge("2026-08-09T12:00:00.000Z", NOW)).toBe("3d ago");
  });

  it("falls back to a plain date past 90 days", () => {
    expect(formatAge("2026-01-01T12:00:00.000Z", NOW)).toBe("2026-01-01");
  });

  it("renders an em dash when there is no timestamp", () => {
    expect(formatAge(null, NOW)).toBe("—");
  });
});

describe("groupByAssignee", () => {
  it("counts per assignee, busiest first", () => {
    const result = groupByAssignee([
      epic({ assignee: "Dori Kiss" }),
      epic({ assignee: "Samanta Amaral" }),
      epic({ assignee: "Samanta Amaral" }),
    ]);
    expect(result).toEqual([
      { assignee: "Samanta Amaral", count: 2 },
      { assignee: "Dori Kiss", count: 1 },
    ]);
  });

  it("buckets missing assignees under Unassigned", () => {
    expect(groupByAssignee([epic({ assignee: null })])).toEqual([
      { assignee: "Unassigned", count: 1 },
    ]);
  });

  it("breaks count ties alphabetically", () => {
    const result = groupByAssignee([
      epic({ assignee: "Zoe" }),
      epic({ assignee: "Adam" }),
    ]);
    expect(result.map((r) => r.assignee)).toEqual(["Adam", "Zoe"]);
  });
});
