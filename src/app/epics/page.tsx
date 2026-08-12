import Link from "next/link";
import { Badge, Card, SectionLabel, StatCard } from "@/components/ui";
import { IconActivity, IconCustomers, IconProjects } from "@/components/icons";
import { fetchInProgressEpics, type JiraEpic } from "@/lib/jira";
import { formatAge, groupByAssignee, isStale, STALE_AFTER_DAYS } from "@/lib/epics";
import { env } from "@/env";

export const dynamic = "force-dynamic";

export default async function EpicsPage() {
  let epics: JiraEpic[] = [];
  let error: string | null = null;

  try {
    epics = await fetchInProgressEpics();
  } catch (cause) {
    error = cause instanceof Error ? cause.message : "Unknown error";
  }

  const now = new Date();
  const load = groupByAssignee(epics);
  const staleCount = epics.filter((epic) => isStale(epic, now)).length;

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <div className="mb-8 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-secondary-500">
            In-progress epics
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            {env.JIRA_PROJECT_KEY} · status is literally{" "}
            <span className="font-mono text-xs">In Progress</span> · live from Jira
          </p>
        </div>
        <Link href="/" className="text-sm font-semibold text-primary-600 hover:underline">
          ← Home
        </Link>
      </div>

      {error ? (
        <Card className="border-error-200 p-6">
          <SectionLabel className="mb-2 text-error-700">
            Could not reach Jira
          </SectionLabel>
          <p className="text-sm text-neutral-700">{error}</p>
        </Card>
      ) : (
        <>
          <section className="mb-8 grid gap-4 sm:grid-cols-3">
            <StatCard
              label="In progress"
              value={epics.length}
              icon={<IconProjects className="size-5" />}
            />
            <StatCard
              label="Assignees"
              value={load.length}
              icon={<IconCustomers className="size-5" />}
            />
            <StatCard
              label={`Stale > ${STALE_AFTER_DAYS}d`}
              value={staleCount}
              icon={<IconActivity className="size-5" />}
            />
          </section>

          <Card className="mb-8 overflow-hidden">
            <div className="scroll-elegant max-h-[60vh] overflow-auto">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 bg-surface-sections">
                  <tr className="text-2xs uppercase tracking-wide text-neutral-500">
                    <th className="px-4 py-2 font-bold">Key</th>
                    <th className="px-4 py-2 font-bold">Summary</th>
                    <th className="px-4 py-2 font-bold">Assignee</th>
                    <th className="px-4 py-2 font-bold">Updated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {epics.map((epic) => (
                    <tr key={epic.id} className="hover:bg-neutral-50">
                      <td className="px-4 py-2 whitespace-nowrap">
                        <a
                          href={epic.url}
                          target="_blank"
                          rel="noreferrer"
                          className="font-mono text-xs font-bold text-primary-600 hover:underline"
                        >
                          {epic.key}
                        </a>
                      </td>
                      <td className="px-4 py-2 text-neutral-800">{epic.summary}</td>
                      <td className="px-4 py-2 whitespace-nowrap text-neutral-600">
                        {epic.assignee ?? "Unassigned"}
                      </td>
                      <td className="px-4 py-2 whitespace-nowrap">
                        {isStale(epic, now) ? (
                          <Badge tone="amber">{formatAge(epic.updated, now)}</Badge>
                        ) : (
                          <span className="text-neutral-500">
                            {formatAge(epic.updated, now)}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {epics.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-6 text-center text-neutral-500">
                        No in-progress epics found.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </Card>

          {load.length > 0 ? (
            <Card className="p-6">
              <SectionLabel className="mb-3">Load by assignee</SectionLabel>
              <ul className="space-y-2 text-sm">
                {load.map(({ assignee, count }) => (
                  <li key={assignee} className="flex items-center justify-between gap-4">
                    <span className="text-neutral-700">{assignee}</span>
                    <span className="font-bold text-secondary-500">{count}</span>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
        </>
      )}
    </main>
  );
}
