import "server-only";
import { z } from "zod";
import { env } from "@/env";

/**
 * Jira Cloud REST client.
 *
 * Auth is HTTP Basic with `email:apiToken` — the token alone is not a bearer
 * credential. Search uses `/rest/api/3/search/jql`; the older `/rest/api/3/search`
 * was removed by Atlassian in 2025 and paginates by `nextPageToken`, not `startAt`.
 */

/* ------------------------------------------------------------------ config */

export type JiraConfig = {
  siteUrl: string;
  email: string;
  apiToken: string;
  projectKey: string;
};

/**
 * Asserts the Jira credentials are present. Throws a message that names the
 * missing variables rather than surfacing an opaque 401 later on.
 */
export function requireJiraConfig(): JiraConfig {
  const missing: string[] = [];
  if (!env.JIRA_EMAIL) missing.push("JIRA_EMAIL");
  if (!env.JIRA_API_TOKEN) missing.push("JIRA_API_TOKEN");

  if (missing.length > 0) {
    throw new Error(
      `Jira is not configured — missing ${missing.join(", ")}. ` +
        `Set these in .env.local for local dev, or with \`vercel env add\` for deployments.`,
    );
  }

  return {
    siteUrl: env.JIRA_SITE_URL.replace(/\/+$/, ""),
    email: env.JIRA_EMAIL!,
    apiToken: env.JIRA_API_TOKEN!,
    projectKey: env.JIRA_PROJECT_KEY,
  };
}

/* -------------------------------------------------------------------- JQL */

/**
 * Escapes a value for safe interpolation into a quoted JQL string literal.
 * JQL escapes with backslashes, so backslash itself must be escaped first.
 */
export function escapeJqlValue(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

/**
 * Epics whose status is literally "In Progress".
 *
 * Deliberately `status`, not `statusCategory`: the DOD board has other statuses
 * ("Customer Feedback", "Ready for DO") that share the In Progress *category*
 * but are not what we mean by in-progress here.
 */
export function inProgressEpicsJql(projectKey: string): string {
  return (
    `project = "${escapeJqlValue(projectKey)}" ` +
    `AND issuetype = Epic ` +
    `AND status = "In Progress" ` +
    `ORDER BY updated DESC`
  );
}

/* --------------------------------------------------------------- response */

const issueSchema = z.object({
  id: z.string(),
  key: z.string(),
  fields: z.object({
    summary: z.string().nullish(),
    updated: z.string().nullish(),
    created: z.string().nullish(),
    status: z
      .object({
        name: z.string(),
        statusCategory: z.object({ key: z.string() }).nullish(),
      })
      .nullish(),
    assignee: z
      .object({
        displayName: z.string().nullish(),
        emailAddress: z.string().nullish(),
      })
      .nullish(),
    priority: z.object({ name: z.string() }).nullish(),
  }),
});

const searchResponseSchema = z.object({
  issues: z.array(issueSchema).default([]),
  nextPageToken: z.string().nullish(),
  isLast: z.boolean().nullish(),
});

/** Flattened shape the UI consumes. */
export type JiraEpic = {
  id: string;
  key: string;
  url: string;
  summary: string;
  status: string;
  assignee: string | null;
  priority: string | null;
  updated: string | null;
  created: string | null;
};

export function toEpic(
  issue: z.infer<typeof issueSchema>,
  siteUrl: string,
): JiraEpic {
  return {
    id: issue.id,
    key: issue.key,
    url: `${siteUrl}/browse/${issue.key}`,
    summary: issue.fields.summary?.trim() || "(no summary)",
    status: issue.fields.status?.name ?? "Unknown",
    assignee: issue.fields.assignee?.displayName ?? null,
    priority: issue.fields.priority?.name ?? null,
    updated: issue.fields.updated ?? null,
    created: issue.fields.created ?? null,
  };
}

/* ----------------------------------------------------------------- client */

const FIELDS = [
  "summary",
  "status",
  "assignee",
  "priority",
  "updated",
  "created",
];

/** Guards against an unexpected pagination loop on a large or cyclic result. */
const MAX_PAGES = 20;

function authHeader(config: JiraConfig): string {
  const encoded = Buffer.from(`${config.email}:${config.apiToken}`).toString(
    "base64",
  );
  return `Basic ${encoded}`;
}

async function searchPage(
  config: JiraConfig,
  jql: string,
  nextPageToken?: string,
): Promise<z.infer<typeof searchResponseSchema>> {
  const response = await fetch(`${config.siteUrl}/rest/api/3/search/jql`, {
    method: "POST",
    headers: {
      Authorization: authHeader(config),
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      jql,
      fields: FIELDS,
      maxResults: 100,
      ...(nextPageToken ? { nextPageToken } : {}),
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(
      `Jira search failed: ${response.status} ${response.statusText}` +
        (body ? ` — ${body.slice(0, 300)}` : ""),
    );
  }

  return searchResponseSchema.parse(await response.json());
}

/** Every epic on the configured project whose status is literally "In Progress". */
export async function fetchInProgressEpics(): Promise<JiraEpic[]> {
  const config = requireJiraConfig();
  const jql = inProgressEpicsJql(config.projectKey);

  const epics: JiraEpic[] = [];
  let nextPageToken: string | undefined;

  for (let page = 0; page < MAX_PAGES; page++) {
    const data = await searchPage(config, jql, nextPageToken);
    epics.push(...data.issues.map((issue) => toEpic(issue, config.siteUrl)));

    nextPageToken = data.nextPageToken ?? undefined;
    if (!nextPageToken || data.isLast) break;
  }

  return epics;
}
