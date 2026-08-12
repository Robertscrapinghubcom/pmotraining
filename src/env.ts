import "server-only";
import { z } from "zod";

/**
 * Typed env module — the single place config is read.
 * Never reach for `process.env` elsewhere in the app.
 *
 * Jira values are optional here on purpose: `next build` imports this module
 * during prerendering, and a hard failure would break builds in environments
 * that legitimately have no Jira credentials. Consumers assert what they need
 * at call time instead — see `requireJiraConfig()` in `@/lib/jira`.
 */
const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  APP_NAME: z.string().min(1).default("PMO Training"),

  JIRA_SITE_URL: z.url().default("https://zyte.atlassian.net"),
  JIRA_EMAIL: z.email().optional(),
  JIRA_API_TOKEN: z.string().min(1).optional(),
  JIRA_PROJECT_KEY: z.string().min(1).default("DOD"),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  throw new Error(
    `Invalid environment variables:\n${z.prettifyError(parsed.error)}`,
  );
}

export const env = parsed.data;
