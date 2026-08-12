import type { JiraEpic } from "@/lib/jira";

/**
 * Pure presentation logic for epic lists — no I/O, no secrets, so this is safe
 * to unit test and to import from either a server or client component.
 */

/** Whole days between `iso` and `now`. Returns null for missing/unparseable input. */
export function daysSince(iso: string | null, now: Date): number | null {
  if (!iso) return null;
  const then = new Date(iso);
  if (Number.isNaN(then.getTime())) return null;
  return Math.floor((now.getTime() - then.getTime()) / 86_400_000);
}

/** Default threshold, in days, past which an in-progress epic looks neglected. */
export const STALE_AFTER_DAYS = 21;

export function isStale(
  epic: JiraEpic,
  now: Date,
  thresholdDays: number = STALE_AFTER_DAYS,
): boolean {
  const days = daysSince(epic.updated, now);
  return days !== null && days >= thresholdDays;
}

/** "today" / "3d ago" / "2026-05-01" once it is far enough back to want a date. */
export function formatAge(iso: string | null, now: Date): string {
  const days = daysSince(iso, now);
  if (days === null) return "—";
  if (days <= 0) return "today";
  if (days === 1) return "1d ago";
  if (days < 90) return `${days}d ago`;
  return iso!.slice(0, 10);
}

export type AssigneeLoad = { assignee: string; count: number };

/** Epic counts per assignee, busiest first, ties broken alphabetically. */
export function groupByAssignee(epics: JiraEpic[]): AssigneeLoad[] {
  const counts = new Map<string, number>();
  for (const epic of epics) {
    const key = epic.assignee ?? "Unassigned";
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([assignee, count]) => ({ assignee, count }))
    .sort((a, b) => b.count - a.count || a.assignee.localeCompare(b.assignee));
}
